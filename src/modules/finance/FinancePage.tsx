import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { MetricCard } from '../../components/MetricCard';
import { formatDateTime, formatMoney, formatRate } from '../../utils/formatters';
import { hasPermission } from '../../utils/transferMath';
import { CashMovement, TransferStatus, UserRole } from '../../types';

export const FinancePage: React.FC = () => {
  const {
    state,
    currentUser,
    currentExchangeRate,
    addExchangeRate,
    updateFeeTier,
    recordCashMovement,
  } = useApp();

  const [newRate, setNewRate] = useState(String(currentExchangeRate.rate));
  const [rateNote, setRateNote] = useState('');

  const [moveRegId, setMoveRegId] = useState(
    currentUser?.role === UserRole.AGENT && currentUser.branchId
      ? state.cashRegisters.find((r) => r.branchId === currentUser.branchId)?.id ?? state.cashRegisters[0]?.id ?? ''
      : state.cashRegisters[0]?.id ?? ''
  );
  const [moveType, setMoveType] = useState<CashMovement['type']>('ENTREE');
  const [moveAmount, setMoveAmount] = useState('');
  const [moveRef, setMoveRef] = useState('');
  const [moveDesc, setMoveDesc] = useState('');

  const canEditRates = currentUser ? hasPermission(currentUser.role, 'canManageExchangeRates') : false;
  const canEditFees = currentUser ? hasPermission(currentUser.role, 'canManageFees') : false;

  const visibleRegisters =
    currentUser?.role === UserRole.AGENT && currentUser.branchId
      ? state.cashRegisters.filter((r) => r.branchId === currentUser.branchId)
      : state.cashRegisters;

  const totalSentBSD = state.transfers
    .filter((t) => t.status !== TransferStatus.ANNULE)
    .reduce((s, t) => s + t.amountSentBSD, 0);
  const totalFeesBSD = state.transfers
    .filter((t) => t.status !== TransferStatus.ANNULE)
    .reduce((s, t) => s + t.feeBSD, 0);
  const totalCommBSD = state.commissions.reduce((s, c) => s + c.amountBSD, 0);
  const totalDiscrepancy = visibleRegisters.filter((r) => r.discrepancy !== 0).length;

  const handleRateUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(newRate);
    if (!Number.isFinite(num) || num <= 0) return;
    addExchangeRate(num, rateNote);
    setRateNote('');
  };

  const handleCashSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(moveAmount);
    if (!Number.isFinite(num) || num <= 0 || !moveDesc.trim()) return;
    recordCashMovement({
      registerId: moveRegId,
      type: moveType,
      amount: num,
      reference: moveRef,
      description: moveDesc,
    });
    setMoveAmount('');
    setMoveRef('');
    setMoveDesc('');
  };

  return (
    <div className="space-y-7">
      <div>
        <h2 className="text-xl font-bold text-[#0B192C]">Finance, trésorerie &amp; taux de change</h2>
        <p className="text-xs text-slate-500">
          Les anciens transferts conservent systématiquement leur taux d&apos;origine et ne sont jamais recalculés rétroactivement.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard label="Total envoyé (BSD)" value={formatMoney(totalSentBSD, 'BSD')} accent="teal" />
        <MetricCard label="Frais collectés" value={formatMoney(totalFeesBSD, 'BSD')} />
        <MetricCard label="Commissions distribuées" value={formatMoney(totalCommBSD, 'BSD')} />
        <MetricCard
          label="Écarts de caisse"
          value={String(totalDiscrepancy)}
          detail={totalDiscrepancy > 0 ? 'Vérification requise' : 'Équilibre nominal'}
          accent={totalDiscrepancy > 0 ? 'crimson' : 'default'}
        />
      </div>

      {/* Exchange Rate + Cash Movement Declaration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0B192C]">Taux de change officiel</h3>
              <p className="text-xs text-slate-500">Taux actuel : <span className="font-numeric font-semibold text-[#0F766E]">{formatRate(currentExchangeRate.rate)}</span></p>
            </div>
          </div>

          {canEditRates ? (
            <form onSubmit={handleRateUpdate} className="space-y-3 border-b border-slate-200 pb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="er-val" className="block text-xs font-medium text-slate-700 mb-1">Nouveau taux (HTG pour 1 BSD)</label>
                  <input id="er-val" type="number" step="0.01" min={1} value={newRate} onChange={(e) => setNewRate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric" required />
                </div>
                <div>
                  <label htmlFor="er-note" className="block text-xs font-medium text-slate-700 mb-1">Justification</label>
                  <input id="er-note" type="text" value={rateNote} onChange={(e) => setRateNote(e.target.value)} placeholder="Ajustement marché..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <button type="submit" className="rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer">
                Publier le nouveau taux
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-3 border border-slate-200">
              Modification réservée à la Direction (Administrateur ou Super Administrateur).
            </p>
          )}

          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2">Historique des taux</h4>
            <ul className="divide-y divide-slate-100 text-xs">
              {[...state.exchangeRates].reverse().map((r) => (
                <li key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-numeric font-semibold text-[#0B192C]">{formatRate(r.rate)}</p>
                    <p className="text-[11px] text-slate-500">{r.setByName} · {r.note}</p>
                  </div>
                  <div className="text-right">
                    <span className={`font-medium ${r.isCurrent ? 'text-[#0F766E]' : 'text-slate-400'}`}>
                      {r.isCurrent ? 'Actif' : 'Archivé'}
                    </span>
                    <p className="font-numeric text-[11px] text-slate-400">{formatDateTime(r.effectiveFrom)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#0B192C]">Déclaration de mouvement de caisse</h3>
            <p className="text-xs text-slate-500">Enregistrement traçable dans le registre comptable.</p>
          </div>

          <form onSubmit={handleCashSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cm-reg" className="block text-xs font-medium text-slate-700 mb-1">Caisse</label>
                <select id="cm-reg" value={moveRegId} onChange={(e) => setMoveRegId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs">
                  {visibleRegisters.map((r) => (
                    <option key={r.id} value={r.id}>{r.label} ({r.currency})</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cm-type" className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                <select id="cm-type" value={moveType} onChange={(e) => setMoveType(e.target.value as CashMovement['type'])} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs">
                  <option value="ENTREE">Entrée / Alimentation</option>
                  <option value="SORTIE">Sortie / Versement</option>
                  <option value="AJUSTEMENT">Ajustement d&apos;inventaire</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cm-amt" className="block text-xs font-medium text-slate-700 mb-1">Montant</label>
                <input id="cm-amt" type="number" step="0.01" min={1} value={moveAmount} onChange={(e) => setMoveAmount(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric" required />
              </div>
              <div>
                <label htmlFor="cm-ref" className="block text-xs font-medium text-slate-700 mb-1">Référence</label>
                <input id="cm-ref" type="text" value={moveRef} onChange={(e) => setMoveRef(e.target.value)} placeholder="BORD-001" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric" />
              </div>
            </div>
            <div>
              <label htmlFor="cm-desc" className="block text-xs font-medium text-slate-700 mb-1">Libellé / Justification</label>
              <input id="cm-desc" type="text" value={moveDesc} onChange={(e) => setMoveDesc(e.target.value)} placeholder="Approvisionnement espèces agence..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" required />
            </div>
            <button type="submit" className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer">
              Enregistrer l&apos;opération
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4">
            <h4 className="text-xs font-semibold text-slate-700 mb-2">Soldes des caisses</h4>
            <div className="space-y-2 text-xs">
              {visibleRegisters.map((r) => (
                <div key={r.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-medium text-[#0B192C]">{r.label}</p>
                    <p className={`text-[11px] font-numeric ${r.discrepancy !== 0 ? 'text-red-700' : 'text-slate-400'}`}>
                      Écart : {formatMoney(r.discrepancy, r.currency)}
                    </p>
                  </div>
                  <p className="font-numeric font-semibold text-[#0B192C]">{formatMoney(r.currentBalance, r.currency)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fee Tiers Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-[#0B192C]">Grille des frais de transfert (BSD)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Tranche</th>
                <th className="py-3 px-4 font-medium text-right">Fixe (BSD)</th>
                <th className="py-3 px-4 font-medium text-right">Pourcentage</th>
                <th className="py-3 px-4 font-medium">Statut</th>
                {canEditFees && <th className="py-3 px-4 font-medium text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.feeTiers.map((tier) => (
                <tr key={tier.id}>
                  <td className="py-3 px-4 font-medium text-[#0B192C]">{tier.label}</td>
                  <td className="py-3 px-4 text-right font-numeric">{tier.flatFeeBSD.toFixed(2)} BSD</td>
                  <td className="py-3 px-4 text-right font-numeric">{tier.percentFee.toFixed(2)} %</td>
                  <td className="py-3 px-4">
                    <span className={tier.isActive ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                      {tier.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {canEditFees && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => updateFeeTier(tier.id, tier.flatFeeBSD, tier.percentFee, !tier.isActive)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {tier.isActive ? 'Désactiver' : 'Activer'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
