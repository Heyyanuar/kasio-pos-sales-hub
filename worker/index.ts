export interface Env {
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
  GOOGLE_PLACES_API_KEY?: string;
  SERPER_API_KEY?: string;
}

interface CrawlRequestBody {
  query: string;
  city: string;
  source: 'google_maps' | 'instagram' | 'delivery_dir';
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
    const timer = setTimeout(() => controller.abort(), 4000);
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

function generateSmartDemoLeads(
  query: string,
  city: string,
  source: 'google_maps' | 'instagram' | 'delivery_dir',
): CrawledLead[] {
  const cleanCity = city.trim() || 'Jakarta Selatan';
  const cleanQuery = query.trim() || 'Coffee Shop';
  const citySlug = cleanCity.toLowerCase().replace(/[^a-z0-9]/g, '');

  const prefixes = [
    { name: 'Kopi Ruas', cat: 'Coffee Shop', street: 'Jl. Kemang Raya No. 42', hint: 'Kasir manual / buku nota' },
    { name: 'Dapur Nusantara', cat: 'Restoran', street: 'Jl. Merdeka Barat No. 18', hint: 'Belum terintegrasi QR Order' },
    { name: 'Bakehouse & Co', cat: 'Bakery & Pastry', street: 'Jl. Diponegoro No. 77', hint: '2 cabang, butuh laporan stok' },
    { name: 'Kedai Senja', cat: 'Cafe & Eatery', street: 'Jl. Sudirman No. 105', hint: 'Ramai saat weekend' },
    { name: 'Bistro Pelita', cat: 'Restoran Keluarga', street: 'Jl. Ahmad Yani No. 29', hint: 'Ingin pisah printer dapur' },
    { name: 'Roastery Titik Temu', cat: 'Coffee Shop', street: 'Jl. Pahlawan No. 63', hint: 'Aktif GoFood & GrabFood' },
    { name: 'Warung Sambal Juara', cat: 'UMKM Kuliner', street: 'Jl. Veteran No. 14', hint: 'Order online tinggi' },
    { name: 'Sore Artisan Tea & Gelato', cat: 'Dessert Cafe', street: 'Jl. Asia Afrika No. 88', hint: 'Baru buka 3 bulan lalu' },
  ];

  return prefixes.map((item, idx) => {
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const phoneNum = `0812${String(3410 + idx * 137).padStart(4, '0')}${String(5200 + idx * 89).padStart(4, '0')}`;
    const whatsapp = normalizePhoneToWa(phoneNum);
    const hasEmail = idx % 3 !== 2;
    const email = hasEmail ? `halo@${slug}${citySlug.slice(0, 3)}.id` : '';
    const instagram = `@${slug}.${citySlug.slice(0, 4)}`;
    const website = idx % 2 === 0 ? `https://${slug}.id` : '';
    const rating = Number((4.3 + (idx % 6) * 0.1).toFixed(1));
    const reviewCount = 48 + idx * 67;
    const category =
      cleanQuery.toLowerCase().includes('resto') || cleanQuery.toLowerCase().includes('warung')
        ? item.cat
        : idx % 2 === 0
          ? cleanQuery.charAt(0).toUpperCase() + cleanQuery.slice(1)
          : item.cat;

    const leadScore = calculateLeadScore({
      whatsapp,
      email,
      instagram,
      website,
      rating,
      reviewCount,
    });

    return {
      id: `crawl-${Date.now()}-${idx}`,
      businessName: `${item.name} ${cleanCity.split(' ')[0]}`,
      category,
      city: cleanCity,
      address: `${item.street}, ${cleanCity}`,
      phone: phoneNum,
      whatsapp,
      email,
      instagram,
      website,
      source,
      rating,
      reviewCount,
      leadScore,
      hasPosHint: item.hint,
    };
  });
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

    if (url.pathname === '/api/enrich' && request.method === 'POST') {
      try {
        const body = (await request.json()) as { website?: string };
        const enriched = await enrichFromWebsite(body.website ?? '');
        return jsonResponse({ ok: true, data: enriched });
      } catch {
        return jsonResponse({ ok: false, error: 'Gagal memproses enrichment URL.' }, 400);
      }
    }

    if (url.pathname === '/api/crawl' && request.method === 'POST') {
      try {
        const body = (await request.json()) as CrawlRequestBody;
        const query = (body.query || 'Coffee Shop').trim();
        const city = (body.city || 'Jakarta').trim();
        const source = body.source || 'google_maps';
        const googleKey = body.googleApiKey?.trim() || env.GOOGLE_PLACES_API_KEY || '';
        const serperKey = body.serperApiKey?.trim() || env.SERPER_API_KEY || '';

        // 1) Google Places API (New)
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
              maxResultCount: 12,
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

        // 2) Serper.dev API (Google Maps / Instagram / Delivery Directory)
        if (serperKey) {
          const isMaps = source === 'google_maps';
          const endpoint = isMaps ? 'https://google.serper.dev/maps' : 'https://google.serper.dev/search';
          const searchQ =
            source === 'instagram'
              ? `site:instagram.com "${query}" "${city}"`
              : source === 'delivery_dir'
                ? `(site:gofood.co.id OR site:pergikuliner.com) "${query}" "${city}"`
                : `${query} ${city}`;

          const serperRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-API-KEY': serperKey,
            },
            body: JSON.stringify({ q: searchQ, gl: 'id', hl: 'id', num: 12 }),
          });

          if (!serperRes.ok) {
            return jsonResponse({ ok: false, error: `Serper API error (${serperRes.status})` }, 502);
          }

          const data = (await serperRes.json()) as {
            places?: Array<{
              title?: string;
              address?: string;
              phoneNumber?: string;
              website?: string;
              rating?: number;
              ratingCount?: number;
              category?: string;
            }>;
            organic?: Array<{
              title?: string;
              link?: string;
              snippet?: string;
            }>;
          };

          if (isMaps && data.places) {
            const results: CrawledLead[] = [];
            for (let i = 0; i < data.places.length; i++) {
              const p = data.places[i];
              const phone = p.phoneNumber || '';
              let whatsapp = normalizePhoneToWa(phone);
              let email = '';
              let instagram = '';
              const website = p.website || '';

              if (body.enrichWebsite && website && i < 6) {
                const extra = await enrichFromWebsite(website);
                if (extra.email) email = extra.email;
                if (extra.whatsapp) whatsapp = extra.whatsapp;
                if (extra.instagram) instagram = extra.instagram;
              }

              results.push({
                id: `serper-m-${Date.now()}-${i}`,
                businessName: p.title || 'Tanpa Nama',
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
            return jsonResponse({ ok: true, mode: 'live_serper_maps', results });
          }

          const organic = data.organic ?? [];
          const results: CrawledLead[] = organic.map((item, i) => {
            const snippet = item.snippet || '';
            const link = item.link || '';
            const igMatch = link.match(/instagram\.com\/([a-zA-Z0-9._]+)/i);
            const emailMatch = snippet.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            const phoneMatch = snippet.match(/(?:\+62|62|08)\d{8,12}/);
            const phone = phoneMatch ? phoneMatch[0] : '';
            const whatsapp = normalizePhoneToWa(phone);
            const instagram = igMatch ? `@${igMatch[1]}` : '';
            const email = emailMatch ? emailMatch[0] : '';

            return {
              id: `serper-o-${Date.now()}-${i}`,
              businessName: (item.title || 'UMKM Kuliner').split('•')[0].split('|')[0].trim(),
              category: query,
              city,
              address: city,
              phone,
              whatsapp,
              email,
              instagram,
              website: link,
              source,
              rating: 4.5,
              reviewCount: 25,
              leadScore: calculateLeadScore({ whatsapp, email, instagram, website: link, rating: 4.5, reviewCount: 25 }),
            };
          });
          return jsonResponse({ ok: true, mode: 'live_serper_search', results });
        }

        // 3) Smart Demo Mode (no API keys configured yet)
        const demoResults = generateSmartDemoLeads(query, city, source);
        return jsonResponse({
          ok: true,
          mode: 'demo',
          message: 'Menampilkan hasil Smart Demo Crawler. Masukkan Google Places / Serper API Key di menu Pengaturan untuk live crawling.',
          results: demoResults,
        });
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
