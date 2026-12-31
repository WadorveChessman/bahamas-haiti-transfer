import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { formatMoney } from '../../utils/formatters';

export const AgentsPage: React.FC = () => {
  const { state, addAgent, toggleAgentStatus } = useApp();
  const [open, setOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [branchId, setBranchId] = useState(state.branches[0]?.id ?? '');
  const [roleLabel, setRoleLabel] = useState('Guichetier Envoi / Retrait');
  const [canSend, setCanSend] = useState(true);
  const [canPayout, setCanPayout] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    const res = addAgent({
      fullName,
      email,
      phone,
      address,
      branchId,
      roleLabel,
      permissions: {
        canSend,
        canPayout,
        canConfirmFunding: canSend,
        canDeclareCash: true,
      },
    });
    if (res.ok) {
      setOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setAddress('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B192C]">Gestion des agents</h2>
          <p className="text-xs text-slate-500">
            Affectation aux agences des Bahamas et d&apos;Haïti, contrôle des permissions et statuts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nouvel agent
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Agent</th>
                <th className="py-3 px-4 font-medium">Agence affectée</th>
                <th className="py-3 px-4 font-medium">Droits</th>
                <th className="py-3 px-4 font-medium text-right">Commissions</th>
                <th className="py-3 px-4 font-medium">Statut</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.agents.map((ag) => {
                const branch = state.branches.find((b) => b.id === ag.branchId);
                return (
                  <tr key={ag.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B192C]">{ag.fullName}</p>
                      <p className="font-numeric text-[11px] text-slate-500">{ag.agentCode} · {ag.loginIdentifier}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {branch?.name ?? ag.city}
                      <span className="block text-[11px] text-slate-400">{ag.roleLabel}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {[
                        ag.permissions.canSend && 'Envoi',
                        ag.permissions.canConfirmFunding && 'Financement',
                        ag.permissions.canPayout && 'Retrait',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </td>
                    <td className="py-3 px-4 text-right font-numeric font-medium text-[#0B192C]">
                      {formatMoney(ag.commissionBalanceBSD, 'BSD')}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`font-medium ${ag.status === 'ACTIF' ? 'text-emerald-700' : 'text-red-700'}`}>
                        {ag.status === 'ACTIF' ? 'Actif' : 'Suspendu'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleAgentStatus(ag.id)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {ag.status === 'ACTIF' ? 'Suspendre' : 'Réactiver'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="Créer un agent">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-[#0B192C]">Créer un compte agent</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="ag-name" className="block text-xs font-medium text-slate-700 mb-1">Nom complet</label>
                <input id="ag-name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ag-email" className="block text-xs font-medium text-slate-700 mb-1">Identifiant (e-mail)</label>
                  <input id="ag-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label htmlFor="ag-phone" className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
                  <input id="ag-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ag-branch" className="block text-xs font-medium text-slate-700 mb-1">Agence</label>
                  <select id="ag-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                    {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ag-role" className="block text-xs font-medium text-slate-700 mb-1">Fonction</label>
                  <input id="ag-role" type="text" value={roleLabel} onChange={(e) => setRoleLabel(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="ag-addr" className="block text-xs font-medium text-slate-700 mb-1">Adresse</label>
                <input id="ag-addr" type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex items-center gap-6 text-xs text-slate-700 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={canSend} onChange={(e) => setCanSend(e.target.checked)} className="rounded border-slate-300" />
                  Autoriser l&apos;envoi
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={canPayout} onChange={(e) => setCanPayout(e.target.checked)} className="rounded border-slate-300" />
                  Autoriser le retrait
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer">Annuler</button>
                <button type="submit" className="rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer">Créer l&apos;agent</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
