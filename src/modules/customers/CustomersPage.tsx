import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Search, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { findPotentialDuplicateCustomer, maskDocumentNumber } from '../../utils/transferMath';
import { formatMoney } from '../../utils/formatters';
import { ID_DOCUMENT_LABELS } from '../../config/constants';
import { CountryCode, IdentityDocument } from '../../types';

export const CustomersPage: React.FC = () => {
  const { state, addCustomer, verifyCustomer } = useApp();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState<CountryCode>('BS');
  const [city, setCity] = useState('Nassau');
  const [docType, setDocType] = useState<IdentityDocument['type']>('PASSEPORT');
  const [docNum, setDocNum] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.customers;
    return state.customers.filter((c) =>
      `${c.customerCode} ${c.firstName} ${c.lastName} ${c.phone} ${c.city}`.toLowerCase().includes(q)
    );
  }, [state.customers, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!firstName.trim() || !lastName.trim() || !phone.trim()) {
      setFormError('Nom, prénom et téléphone sont requis.');
      return;
    }
    const dup = findPotentialDuplicateCustomer(state.customers, phone, firstName, lastName);
    if (dup) {
      setFormError(`Doublon détecté : le client ${dup.firstName} ${dup.lastName} (${dup.customerCode}) existe déjà.`);
      return;
    }
    const res = addCustomer({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dateOfBirth: dob || '1990-01-01',
      phone: phone.trim(),
      address: address.trim(),
      country,
      city: city.trim(),
      verificationStatus: 'EN_ATTENTE',
      identityDocuments: docNum.trim()
        ? [
            {
              id: `doc-${Date.now()}`,
              customerId: '',
              type: docType,
              numberMasked: maskDocumentNumber(docNum),
              issuingCountry: country,
              expiresAt: '2030-01-01',
              verified: false,
            },
          ]
        : [],
    });
    if (res.ok) {
      setCreateOpen(false);
      setFirstName('');
      setLastName('');
      setPhone('');
      setAddress('');
      setDocNum('');
    } else {
      setFormError(res.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B192C]">Répertoire clients</h2>
          <p className="text-xs text-slate-500">
            Fichier central avec détection des doublons et protection des pièces d&apos;identité.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Enregistrer un client
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom, téléphone ou identifiant..."
          aria-label="Rechercher un client"
          className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Client</th>
                <th className="py-3 px-4 font-medium">Contact &amp; Ville</th>
                <th className="py-3 px-4 font-medium">Pièce d&apos;identité</th>
                <th className="py-3 px-4 font-medium text-right">Volume envoyé</th>
                <th className="py-3 px-4 font-medium">KYC</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const doc = c.identityDocuments[0];
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B192C]">{c.firstName} {c.lastName}</p>
                      <p className="font-numeric text-[11px] text-slate-500">{c.customerCode}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-numeric text-slate-700">{c.phone}</p>
                      <p className="text-[11px] text-slate-500">{c.city}, {c.country}</p>
                    </td>
                    <td className="py-3 px-4">
                      {doc ? (
                        <p className="text-slate-700">
                          {ID_DOCUMENT_LABELS[doc.type] ?? doc.type} · <span className="font-numeric">{doc.numberMasked}</span>
                        </p>
                      ) : (
                        <span className="text-slate-400">Non renseignée</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-numeric font-medium text-[#0B192C]">
                      {formatMoney(c.totalSentBSD, 'BSD')}
                      <span className="block text-[11px] font-normal text-slate-400">{c.transferCount} envoi{c.transferCount > 1 ? 's' : ''}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          c.verificationStatus === 'VERIFIE' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {c.verificationStatus === 'VERIFIE' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        {c.verificationStatus === 'VERIFIE' ? 'Vérifié' : 'En attente'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {c.verificationStatus !== 'VERIFIE' ? (
                        <button
                          type="button"
                          onClick={() => verifyCustomer(c.id)}
                          className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 cursor-pointer"
                        >
                          Valider KYC
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Archivé</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Nouveau client">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-[#0B192C]">Enregistrer un client</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Fermer" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="c-fn" className="block text-xs font-medium text-slate-700 mb-1">Prénom</label>
                  <input id="c-fn" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label htmlFor="c-ln" className="block text-xs font-medium text-slate-700 mb-1">Nom</label>
                  <input id="c-ln" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
                  <input id="c-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 242..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label htmlFor="c-dob" className="block text-xs font-medium text-slate-700 mb-1">Date de naissance</label>
                  <input id="c-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="c-country" className="block text-xs font-medium text-slate-700 mb-1">Pays</label>
                  <select id="c-country" value={country} onChange={(e) => setCountry(e.target.value as CountryCode)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="BS">Bahamas (BS)</option>
                    <option value="HT">Haïti (HT)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-city" className="block text-xs font-medium text-slate-700 mb-1">Ville</label>
                  <input id="c-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="c-addr" className="block text-xs font-medium text-slate-700 mb-1">Adresse complète</label>
                <input id="c-addr" type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label htmlFor="c-dt" className="block text-xs font-medium text-slate-700 mb-1">Pièce d&apos;identité</label>
                  <select id="c-dt" value={docType} onChange={(e) => setDocType(e.target.value as IdentityDocument['type'])} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="PASSEPORT">Passeport</option>
                    <option value="CARTE_RESIDENT">Carte de résident</option>
                    <option value="PERMIS_CONDUIRE">Permis de conduire</option>
                    <option value="CIN_HT">CIN Haïti</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-dn" className="block text-xs font-medium text-slate-700 mb-1">Numéro (masqué auto)</label>
                  <input id="c-dn" type="text" value={docNum} onChange={(e) => setDocNum(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric" />
                </div>
              </div>
              {formError && <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer">Annuler</button>
                <button type="submit" className="rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
