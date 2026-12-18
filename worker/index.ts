export interface Env {
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
  GOOGLE_PLACES_API_KEY?: string;
  SERPER_API_KEY?: string;
  APP_ACCESS_CODE?: string;
}

interface CrawlRequestBody {
  query: string;
  city: string;
  source: 'google_maps' | 'instagram' | 'delivery_dir';
  limit?: number;
  googleApiKey?: string;
  serperApiKey?: string;
  enrichWebsite?: boolean;
}

interface CrawledLead {
  id: string;
  businessName: string;
  category: string;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  website: string;
  source: 'google_maps' | 'instagram' | 'delivery_dir';
  rating: number;
  reviewCount: number;
  leadScore: number;
  hasPosHint?: string;
}

// Simple per-isolate rate limiter (max 15 crawl calls per 10 minutes per IP)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const ipHits = new Map<string, number[]>();

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const prev = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, prev);
    return { allowed: false, remaining: 0 };
  }
  prev.push(now);
  ipHits.set(ip, prev);
  return { allowed: true, remaining: RATE_MAX_REQUESTS - prev.length };
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function verifyAccessCode(request: Request, env: Env): boolean {
  const required = env.APP_ACCESS_CODE?.trim();
  if (!required) return true;
  const provided = request.headers.get('X-Kasio-Access-Code')?.trim() ?? '';
  return provided.length > 0 && timingSafeEqual(provided, required);
}

function normalizePhoneToWa(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

function calculateLeadScore(lead: {
  whatsapp?: string;
  email?: string;
  instagram?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
}): number {
  let score = 20;
  if (lead.whatsapp) score += 25;
  if (lead.email) score += 15;
  if (lead.instagram) score += 10;
  if (lead.website) score += 5;
  if ((lead.rating ?? 0) >= 4.4) score += 10;
  if ((lead.reviewCount ?? 0) >= 100) score += 15;
  else if ((lead.reviewCount ?? 0) >= 40) score += 8;
  return Math.min(100, score);
}

async function enrichFromWebsite(url: string): Promise<{
  email: string;
  whatsapp: string;
  instagram: string;
}> {
  if (!url || !/^https?:\/\//i.test(url)) {
    return { email: '', whatsapp: '', instagram: '' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; KasioSalesBot/1.0)',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return { email: '', whatsapp: '', instagram: '' };
    const html = (await res.text()).slice(0, 120000);

    const emailMatch = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const waMatch = html.match(/(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=)(\d{9,15})/i);
    const igMatch = html.match(/instagram\.com\/([a-zA-Z0-9._]{2,30})/i);

    const ignoredIg = ['p', 'reel', 'explore', 'stories', 'tv', 'accounts'];
    const igHandle =
      igMatch && !ignoredIg.includes(igMatch[1].toLowerCase()) ? `@${igMatch[1]}` : '';

    return {
      email: emailMatch ? emailMatch[0] : '',
      whatsapp: waMatch ? normalizePhoneToWa(waMatch[1]) : '',
      instagram: igHandle,
    };
  } catch {
    return { email: '', whatsapp: '', instagram: '' };
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function fetchSerperMapsPaginated(
  serperKey: string,
  query: string,
  city: string,
  targetLimit: number,
  enrichWebsite: boolean,
): Promise<{ ok: true; results: CrawledLead[] } | { ok: false; error: string }> {
  const maxPages = Math.min(3, Math.ceil(targetLimit / 20));
  const seenKeys = new Set<string>();
  const collected: CrawledLead[] = [];
  let viewportLl = '';
  let enrichedCount = 0;

  for (let page = 1; page <= maxPages; page++) {
    const payload: Record<string, string | number> = {
      q: `${query} ${city}`,
      gl: 'id',
      hl: 'id',
      page,
    };
    if (page > 1 && viewportLl) {
      payload.ll = viewportLl;
    }

    const res = await fetch('https://google.serper.dev/maps', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': serperKey,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errBody = await res.text();
      if (page === 1) {
        return { ok: false, error: `Serper Maps API error (${res.status}): ${errBody.slice(0, 180)}` };
      }
      break;
    }

    const data = (await res.json()) as {
      places?: Array<{
        title?: string;
        address?: string;
        phoneNumber?: string;
        website?: string;
        rating?: number;
        ratingCount?: number;
        category?: string;
        latitude?: number;
        longitude?: number;
      }>;
    };

    const places = data.places ?? [];
    if (places.length === 0) break;

    // Capture coordinates from page 1 for page 2+ pagination (required by Serper Maps API)
    if (page === 1 && !viewportLl) {
      const withCoords = places.find((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number');
      if (withCoords) {
        viewportLl = `@${withCoords.latitude},${withCoords.longitude},13z`;
      }
    }

    for (let i = 0; i < places.length; i++) {
      if (collected.length >= targetLimit) break;
      const p = places[i];
      const title = (p.title || 'Tanpa Nama').trim();
      const dedupKey = `${title.toLowerCase()}|${(p.phoneNumber || p.address || '').toLowerCase()}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      const phone = p.phoneNumber || '';
      let whatsapp = normalizePhoneToWa(phone);
      let email = '';
      let instagram = '';
      const website = p.website || '';

      if (enrichWebsite && website && enrichedCount < 8) {
        enrichedCount++;
        const extra = await enrichFromWebsite(website);
        if (extra.email) email = extra.email;
        if (extra.whatsapp) whatsapp = extra.whatsapp;
        if (extra.instagram) instagram = extra.instagram;
      }

      collected.push({
        id: `serper-m-${Date.now()}-${page}-${i}`,
        businessName: title,
        category: p.category || query,
        city,
        address: p.address || city,
        phone,
        whatsapp,
        email,
        instagram,
        website,
        source: 'google_maps',
        rating: p.rating ?? 0,
        reviewCount: p.ratingCount ?? 0,
        leadScore: calculateLeadScore({
          whatsapp,
          email,
          instagram,
          website,
          rating: p.rating ?? 0,
          reviewCount: p.ratingCount ?? 0,
        }),
      });
    }

    if (collected.length >= targetLimit || (page === 1 && !viewportLl)) break;
  }

  return { ok: true, results: collected };
}

async function fetchSerperWebPaginated(
  serperKey: string,
  query: string,
  city: string,
  source: 'instagram' | 'delivery_dir',
  targetLimit: number,
): Promise<{ ok: true; results: CrawledLead[] } | { ok: false; error: string }> {
  // Hindari operator `site:` karena diblokir oleh akun gratis Serper.dev
  const queries =
    source === 'instagram'
      ? [`${query} ${city} instagram`, `${query} ${city} tiktok`]
      : [`${query} ${city} gofood`, `${query} ${city} pergikuliner`];

  const seenLinks = new Set<string>();
  const collected: CrawledLead[] = [];

  for (const searchQ of queries) {
    if (collected.length >= targetLimit) break;

    const pagesNeeded = Math.min(3, Math.ceil((targetLimit - collected.length) / 20));
    for (let page = 1; page <= pagesNeeded; page++) {
      if (collected.length >= targetLimit) break;

      const res = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': serperKey,
        },
        body: JSON.stringify({
          q: searchQ,
          gl: 'id',
          hl: 'id',
          num: 20,
          page,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        if (collected.length === 0 && page === 1 && searchQ === queries[0]) {
          return {
            ok: false,
            error: `Serper Search API error (${res.status}): ${errBody.slice(0, 180)}`,
          };
        }
        break;
      }

      const data = (await res.json()) as {
        organic?: Array<{
          title?: string;
          link?: string;
          snippet?: string;
        }>;
      };

      const organic = data.organic ?? [];
      if (organic.length === 0) break;

      for (let i = 0; i < organic.length; i++) {
        if (collected.length >= targetLimit) break;
        const item = organic[i];
        const link = item.link || '';
        if (!link || seenLinks.has(link)) continue;
        seenLinks.add(link);

        const snippet = item.snippet || '';
        const igMatch = link.match(/instagram\.com\/([a-zA-Z0-9._]+)/i);
        const ttMatch = link.match(/tiktok\.com\/@([a-zA-Z0-9._]+)/i);
        const ignoredIg = ['p', 'reel', 'explore', 'stories', 'tv', 'accounts', 'tags'];
        const igHandle =
          igMatch && !ignoredIg.includes(igMatch[1].toLowerCase())
            ? `@${igMatch[1]}`
            : ttMatch
              ? `@${ttMatch[1]} (TikTok)`
              : '';

        const emailMatch = snippet.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        const phoneMatch = snippet.match(/(?:\+62|62|08)\d{8,12}/);
        const phone = phoneMatch ? phoneMatch[0] : '';
        const whatsapp = normalizePhoneToWa(phone);
        const email = emailMatch ? emailMatch[0] : '';

        const rawTitle = (item.title || 'UMKM Kuliner')
          .split('•')[0]
          .split('|')[0]
          .split(' - ')[0]
          .replace(/\(@[^)]+\)/g, '')
          .trim();

        collected.push({
          id: `serper-w-${Date.now()}-${page}-${i}`,
          businessName: rawTitle || 'UMKM Kuliner',
          category: query,
          city,
          address: city,
          phone,
          whatsapp,
          email,
          instagram: igHandle,
          website: link,
          source,
          rating: 4.5,
          reviewCount: 25,
          leadScore: calculateLeadScore({
            whatsapp,
            email,
            instagram: igHandle,
            website: link,
            rating: 4.5,
            reviewCount: 25,
          }),
          hasPosHint: snippet ? snippet.slice(0, 110) : undefined,
        });
      }
    }
  }

  return { ok: true, results: collected };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return jsonResponse({
        ok: true,
        service: 'kasio-pos-sales-hub',
        runtime: 'cloudflare-workers',
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === '/api/auth/status' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        protected: Boolean(env.APP_ACCESS_CODE?.trim()),
        hasServerSerperKey: Boolean(env.SERPER_API_KEY?.trim()),
        hasServerGoogleKey: Boolean(env.GOOGLE_PLACES_API_KEY?.trim()),
      });
    }

    if (url.pathname === '/api/auth/verify' && request.method === 'POST') {
      try {
        const body = (await request.json()) as { accessCode?: string };
        const required = env.APP_ACCESS_CODE?.trim();
        if (!required) {
          return jsonResponse({ ok: true, valid: true });
        }
        const valid = Boolean(body.accessCode) && timingSafeEqual(body.accessCode!.trim(), required);
        return jsonResponse({ ok: true, valid }, valid ? 200 : 401);
      } catch {
        return jsonResponse({ ok: false, valid: false }, 400);
      }
    }

    if (url.pathname === '/api/enrich' && request.method === 'POST') {
      if (!verifyAccessCode(request, env)) {
        return jsonResponse({ ok: false, error: 'Akses ditolak. Kode akses tim tidak valid.' }, 401);
      }
      try {
        const body = (await request.json()) as { website?: string };
        const enriched = await enrichFromWebsite(body.website ?? '');
        return jsonResponse({ ok: true, data: enriched });
      } catch {
        return jsonResponse({ ok: false, error: 'Gagal memproses enrichment URL.' }, 400);
      }
    }

    if (url.pathname === '/api/crawl' && request.method === 'POST') {
      if (!verifyAccessCode(request, env)) {
        return jsonResponse({ ok: false, error: 'Akses ditolak. Masukkan Kode Akses Tim terlebih dahulu.' }, 401);
      }

      const clientIp = request.headers.get('CF-Connecting-IP') || 'local';
      const rate = checkRateLimit(clientIp);
      if (!rate.allowed) {
        return jsonResponse(
          {
            ok: false,
            error: 'Batas keamanan tercapai (maks 15x crawl per 10 menit per perangkat). Coba lagi beberapa menit lagi.',
          },
          429,
        );
      }

      try {
        const body = (await request.json()) as CrawlRequestBody;
        const query = (body.query || 'Coffee Shop').trim();
        const city = (body.city || 'Jakarta').trim();
        const source = body.source || 'google_maps';
        const targetLimit = Math.min(60, Math.max(10, Number(body.limit) || 20));
        const googleKey = env.GOOGLE_PLACES_API_KEY?.trim() || body.googleApiKey?.trim() || '';
        const serperKey = env.SERPER_API_KEY?.trim() || body.serperApiKey?.trim() || '';

        // 1) Serper.dev API (prioritized — supports Google Maps up to 60 + IG/TikTok + GoFood/PergiKuliner)
        if (serperKey) {
          if (source === 'google_maps') {
            const mapsRes = await fetchSerperMapsPaginated(
              serperKey,
              query,
              city,
              targetLimit,
              Boolean(body.enrichWebsite),
            );
            if (!mapsRes.ok) {
              return jsonResponse({ ok: false, error: mapsRes.error }, 502);
            }
            return jsonResponse({
              ok: true,
              mode: 'live_serper_maps',
              rateRemaining: rate.remaining,
              results: mapsRes.results,
            });
          }

          const webRes = await fetchSerperWebPaginated(serperKey, query, city, source, targetLimit);
          if (!webRes.ok) {
            return jsonResponse({ ok: false, error: webRes.error }, 502);
          }
          return jsonResponse({
            ok: true,
            mode: 'live_serper_search',
            rateRemaining: rate.remaining,
            results: webRes.results,
          });
        }

        // 2) Google Places API (New) fallback
        if (source === 'google_maps' && googleKey) {
          const placesRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': googleKey,
              'X-Goog-FieldMask':
                'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.primaryTypeDisplayName',
            },
            body: JSON.stringify({
              textQuery: `${query} di ${city}`,
              languageCode: 'id',
              maxResultCount: Math.min(20, targetLimit),
            }),
          });

          if (!placesRes.ok) {
            const errText = await placesRes.text();
            return jsonResponse(
              { ok: false, error: `Google Places API error (${placesRes.status}): ${errText.slice(0, 180)}` },
              502,
            );
          }

          const placesJson = (await placesRes.json()) as {
            places?: Array<{
              id?: string;
              displayName?: { text?: string };
              formattedAddress?: string;
              nationalPhoneNumber?: string;
              internationalPhoneNumber?: string;
              websiteUri?: string;
              rating?: number;
              userRatingCount?: number;
              primaryTypeDisplayName?: { text?: string };
            }>;
          };

          const rawPlaces = placesJson.places ?? [];
          const results: CrawledLead[] = [];

          for (let i = 0; i < rawPlaces.length; i++) {
            const p = rawPlaces[i];
            const phone = p.nationalPhoneNumber || p.internationalPhoneNumber || '';
            let whatsapp = normalizePhoneToWa(phone);
            let email = '';
            let instagram = '';
            const website = p.websiteUri || '';

            if (body.enrichWebsite && website && i < 6) {
              const extra = await enrichFromWebsite(website);
              if (extra.email) email = extra.email;
              if (extra.whatsapp) whatsapp = extra.whatsapp;
              if (extra.instagram) instagram = extra.instagram;
            }

            const rating = p.rating ?? 0;
            const reviewCount = p.userRatingCount ?? 0;

            results.push({
              id: p.id || `gmaps-${Date.now()}-${i}`,
              businessName: p.displayName?.text || 'Tanpa Nama',
              category: p.primaryTypeDisplayName?.text || query,
              city,
              address: p.formattedAddress || city,
              phone,
              whatsapp,
              email,
              instagram,
              website,
              source: 'google_maps',
              rating,
              reviewCount,
              leadScore: calculateLeadScore({ whatsapp, email, instagram, website, rating, reviewCount }),
            });
          }

          return jsonResponse({ ok: true, mode: 'live_google_places', results });
        }

        // 3) No API keys configured
        return jsonResponse(
          {
            ok: false,
            error:
              'API Key Crawler belum diisi. Masukkan Serper.dev API Key di menu Tim & Pengaturan atau Cloudflare Worker Secrets (SERPER_API_KEY).',
          },
          400,
        );
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err instanceof Error ? err.message : 'Terjadi kesalahan saat crawling.' },
          500,
        );
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
