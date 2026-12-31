import React, { useState } from 'react';
import { MapPin, Plus, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { HAITI_DEPARTMENTS } from '../../config/constants';
import { hasPermission } from '../../utils/transferMath';
import { formatMoney } from '../../utils/formatters';
import { CountryCode } from '../../types';

export const AgenciesPage: React.FC = () => {
  const { state, currentUser, addBranch, updateBranchStatus } = useApp();
  const [selectedId, setSelectedId] = useState<string>(state.branches[0]?.id ?? '');
  const [createOpen, setCreateOpen] = useState(false);

  const [country, setCountry] = useState<CountryCode>('HT');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [department, setDepartment] = useState('Grand\'Anse');
  const [commune, setCommune] = useState('Jérémie');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [manager, setManager] = useState('');

  const canManage = currentUser ? hasPermission(currentUser.role, 'canManageBranches') : false;
  const selectedBranch = state.branches.find((b) => b.id === selectedId) ?? state.branches[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    const res = addBranch({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      country,
      department,
      city: commune,
      commune,
      address: address.trim(),
      phone: phone.trim(),
      managerName: manager.trim() || 'À désigner',
      status: 'OPERATIONNELLE',
      cashBalanceBSD: 0,
      cashBalanceHTG: 0,
      mapX: country === 'BS' ? 30 : 62 + Math.round((Math.random() - 0.5) * 20),
      mapY: country === 'BS' ? 20 : 72 + Math.round((Math.random() - 0.5) * 14),
    });
    if (res.ok && res.data) {
      setSelectedId(res.data.id);
      setCreateOpen(false);
      setName('');
      setCode('');
      setAddress('');
      setPhone('');
      setManager('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B192C]">Réseau d&apos;agences &amp; carte du corridor</h2>
          <p className="text-xs text-slate-500">
            {state.branches.length} agences couvrant les Bahamas et les départements haïtiens.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ajouter une agence
          </button>
        )}
      </div>

      {/* Interactive Corridor Map + Branch Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-[#0B192C] p-5 text-white relative overflow-hidden min-h-[340px]">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-3 relative z-10">
            <span className="font-medium text-white">Carte interactive du corridor Bahamas — Haïti</span>
            <span>Cliquez sur une agence</span>
          </div>

          <div className="relative h-[280px] w-full rounded-lg bg-[#102542] border border-white/10 overflow-hidden">
            {/* Stylized Maritime SVG Backdrop */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
              {/* Subtle graticule */}
              <path d="M0 25 H100 M0 50 H100 M0 75 H100 M25 0 V100 M50 0 V100 M75 0 V100" stroke="rgba(255,255,255,0.06)" strokeWidth="0.4" />
              {/* Bahamas Archipelago Silhouettes */}
              <path d="M10 12 Q18 10 24 15 L19 19 Q12 17 10 12 Z" fill="#1E3A5F" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
              <path d="M25 20 Q31 19 35 23 L29 27 Q24 24 25 20 Z" fill="#1E3A5F" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
              <path d="M35 12 Q41 11 43 18 L38 20 Q34 16 35 12 Z" fill="#1E3A5F" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
              {/* Corridor Arc Lines */}
              <path d="M30 32 Q52 42 74 71" fill="none" stroke="rgba(20,184,166,0.45)" strokeWidth="0.6" strokeDasharray="1.8 1.5" />
              <path d="M30 32 Q60 32 82 50" fill="none" stroke="rgba(20,184,166,0.35)" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
              <path d="M16 21 Q38 48 52 80" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
              {/* Haiti Silhouette */}
              <path d="M52 79 Q61 78 65 65 Q70 55 82 54 L87 64 L84 85 Q73 89 65 86 Q57 86 52 82 Z" fill="#1E3A5F" stroke="rgba(255,255,255,0.25)" strokeWidth="0.6" />
            </svg>

            <span className="absolute left-3 top-2 text-[10px] font-medium tracking-wide text-slate-300">
              BAHAMAS (BSD)
            </span>
            <span className="absolute right-3 bottom-2 text-[10px] font-medium tracking-wide text-slate-300">
              HAÏTI (HTG)
            </span>

            {state.branches.map((branch) => {
              const active = branch.id === selectedBranch?.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => setSelectedId(branch.id)}
                  style={{ left: `${branch.mapX}%`, top: `${branch.mapY}%` }}
                  aria-label={`Sélectionner l'agence ${branch.name}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#14B8A6] text-[#0B192C] font-semibold scale-110 z-20 shadow-lg'
                      : branch.status === 'MAINTENANCE'
                        ? 'bg-amber-500/90 text-white z-10'
                        : 'bg-white/95 text-[#0B192C] hover:bg-teal-100 z-10'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{branch.city}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Branch Details */}
        {selectedBranch && (
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-numeric text-xs text-slate-500">{selectedBranch.code} · {selectedBranch.country}</p>
                  <h3 className="text-lg font-semibold text-[#0B192C]">{selectedBranch.name}</h3>
                  <p className="text-xs text-slate-600">{selectedBranch.address}</p>
                </div>
                <span className={`text-xs font-medium whitespace-nowrap ${selectedBranch.status === 'OPERATIONNELLE' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {selectedBranch.status === 'OPERATIONNELLE' ? 'Opérationnelle' : selectedBranch.status === 'MAINTENANCE' ? 'Maintenance' : 'Fermée'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-slate-500">Département / District</p>
                  <p className="mt-0.5 font-medium text-[#0B192C]">{selectedBranch.department}</p>
                </div>
                <div>
                  <p className="text-slate-500">Responsable</p>
                  <p className="mt-0.5 font-medium text-[#0B192C]">{selectedBranch.managerName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Téléphone</p>
                  <p className="mt-0.5 font-numeric text-[#0B192C]">{selectedBranch.phone}</p>
                </div>
                <div>
                  <p className="text-slate-500">Solde caisse</p>
                  <p className="mt-0.5 font-numeric font-semibold text-[#0F766E]">
                    {selectedBranch.country === 'BS'
                      ? formatMoney(selectedBranch.cashBalanceBSD, 'BSD')
                      : formatMoney(selectedBranch.cashBalanceHTG, 'HTG')}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500 mb-2">Agents affectés</p>
                <div className="space-y-1.5">
                  {state.agents.filter((a) => a.branchId === selectedBranch.id).length === 0 ? (
                    <p className="text-xs text-slate-400">Aucun agent affecté dans le jeu de données TEST.</p>
                  ) : (
                    state.agents
                      .filter((a) => a.branchId === selectedBranch.id)
                      .map((ag) => (
                        <p key={ag.id} className="text-xs text-slate-700">
                          <strong>{ag.fullName}</strong> · <span className="font-numeric text-slate-500">{ag.agentCode}</span>
                        </p>
                      ))
                  )}
                </div>
              </div>
            </div>

            {canManage && (
              <div className="pt-3 border-t border-slate-200 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateBranchStatus(
                      selectedBranch.id,
                      selectedBranch.status === 'OPERATIONNELLE' ? 'MAINTENANCE' : 'OPERATIONNELLE'
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {selectedBranch.status === 'OPERATIONNELLE' ? 'Passer en maintenance' : 'Réactiver l\'agence'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Directory List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Agence</th>
                <th className="py-3 px-4 font-medium">Zone</th>
                <th className="py-3 px-4 font-medium">Responsable</th>
                <th className="py-3 px-4 font-medium text-right">Solde caisse</th>
                <th className="py-3 px-4 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.branches.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  className={`cursor-pointer hover:bg-slate-50 ${b.id === selectedBranch?.id ? 'bg-teal-50/40' : ''}`}
                >
                  <td className="py-3 px-4 font-numeric font-medium text-[#0B192C]">{b.code}</td>
                  <td className="py-3 px-4 font-medium text-[#0B192C]">{b.name}</td>
                  <td className="py-3 px-4 text-slate-600">{b.department} ({b.country})</td>
                  <td className="py-3 px-4 text-slate-600">{b.managerName}</td>
                  <td className="py-3 px-4 text-right font-numeric font-medium text-[#0B192C]">
                    {b.country === 'BS' ? formatMoney(b.cashBalanceBSD, 'BSD') : formatMoney(b.cashBalanceHTG, 'HTG')}
                  </td>
                  <td className="py-3 px-4">
                    <span className={b.status === 'OPERATIONNELLE' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                      {b.status === 'OPERATIONNELLE' ? 'Opérationnelle' : b.status === 'MAINTENANCE' ? 'Maintenance' : 'Fermée'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Nouvelle agence">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-[#0B192C]">Ajouter une agence</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Fermer" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="br-country" className="block text-xs font-medium text-slate-700 mb-1">Pays</label>
                  <select id="br-country" value={country} onChange={(e) => setCountry(e.target.value as CountryCode)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="HT">Haïti</option>
                    <option value="BS">Bahamas</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="br-code" className="block text-xs font-medium text-slate-700 mb-1">Code agence</label>
                  <input id="br-code" type="text" value={code} onChange={(e) => setCode(e.target.value)} placeholder="HT-JER-06" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric" required />
                </div>
              </div>
              <div>
                <label htmlFor="br-name" className="block text-xs font-medium text-slate-700 mb-1">Nom de l&apos;agence</label>
                <input id="br-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jérémie — Place d'Armes" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="br-dept" className="block text-xs font-medium text-slate-700 mb-1">Département / District</label>
                  {country === 'HT' ? (
                    <select id="br-dept" value={department} onChange={(e) => { setDepartment(e.target.value); setCommune((HAITI_DEPARTMENTS[e.target.value] ?? [''])[0]); }} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      {Object.keys(HAITI_DEPARTMENTS).map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  ) : (
                    <input id="br-dept" type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  )}
                </div>
                <div>
                  <label htmlFor="br-com" className="block text-xs font-medium text-slate-700 mb-1">Ville / Commune</label>
                  <input id="br-com" type="text" value={commune} onChange={(e) => setCommune(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="br-phone" className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
                  <input id="br-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label htmlFor="br-mgr" className="block text-xs font-medium text-slate-700 mb-1">Responsable</label>
                  <input id="br-mgr" type="text" value={manager} onChange={(e) => setManager(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="br-addr" className="block text-xs font-medium text-slate-700 mb-1">Adresse</label>
                <input id="br-addr" type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer">Annuler</button>
                <button type="submit" className="rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer">Créer l&apos;agence</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
