import { useState, type FormEvent } from 'react';
import type { Lead } from '../types';
import { DEFAULT_ONBOARDING } from '../data/seedData';
import { calculateScore, isDuplicateLead, normalizeWa } from '../utils/helpers';
import { ModalDialog } from './ModalDialog';

interface AddLeadModalProps {
  open: boolean;
  existingLeads: Lead[];
  defaultMrr: number;
  onClose: () => void;
  onAdd: (lead: Lead) => void;
}

export function AddLeadModal({
  open,
  existingLeads,
  defaultMrr,
  onClose,
  onAdd,
}: AddLeadModalProps) {
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('Coffee Shop');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [instagram, setInstagram] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const whatsapp = normalizeWa(phone);
    if (isDuplicateLead(existingLeads, { businessName, phone, whatsapp })) {
      setError('Nama usaha atau nomor WhatsApp ini sudah terdaftar di database leads.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      businessName: businessName.trim(),
      category: category.trim() || 'UMKM Kuliner',
      city: city.trim() || 'Indonesia',
      address: address.trim() || city.trim(),
      phone: phone.trim(),
      whatsapp,
      email: email.trim(),
      instagram: instagram.trim(),
      website: '',
      source: 'manual',
      rating: 4.5,
      reviewCount: 25,
      leadScore: calculateScore({ whatsapp, email, instagram, rating: 4.5, reviewCount: 25 }),
      stage: 'new',
      estimatedMrr: defaultMrr,
      assignedTo: 'tm-admin',
      nextFollowUp: today,
      notes: notes.trim(),
      activities: [],
      onboarding: { ...DEFAULT_ONBOARDING },
      createdAt: today,
    };

    onAdd(newLead);
    setBusinessName('');
    setCity('');
    setAddress('');
    setPhone('');
    setEmail('');
    setInstagram('');
    setNotes('');
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Tambah Lead Baru (Manual)"
      subtitle="Sistem otomatis mengecek duplikat & menghitung Lead Score."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Usaha *</label>
            <input
              type="text"
              required
              autoFocus
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Contoh: Kopi Kenangan Senja"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Usaha</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Coffee Shop / Restoran / Bakery"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kota *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Bandung"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp / Telp</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="halo@resto.id"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram</label>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@namacafe"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Jl. Merdeka No. 10..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Awal</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Info tambahan (misal: masih pakai nota manual, punya 2 cabang)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
          >
            Simpan Lead
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
