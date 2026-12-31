import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MetricCard } from '../../components/MetricCard';
import { exportToCsv, formatDateTime, formatMoney } from '../../utils/formatters';
import { filterTransfers } from '../../utils/transferMath';
import { TransferStatus } from '../../types';

export const ReportsPage: React.FC = () => {
  const { state } = useApp();
  const [period, setPeriod] = useState<'AUJOURDHUI' | 'SEMAINE' | 'MOIS' | 'TOUTES'>('MOIS');

  const rows = useMemo(
    () => filterTransfers(state.transfers, { datePreset: period }),
    [state.transfers, period]
  );

  const summary = useMemo(() => {
    const valid = rows.filter((t) => t.status !== TransferStatus.ANNULE);
    const paid = rows.filter((t) => t.status === TransferStatus.PAYE);
    const cancelled = rows.filter((t) => t.status === TransferStatus.ANNULE);
    const pending = rows.filter(
      (t) =>
        t.status === TransferStatus.EN_ATTENTE_DE_FINANCEMENT ||
        t.status === TransferStatus.DISPONIBLE_AU_RETRAIT ||
        t.status === TransferStatus.EN_VERIFICATION
    );
    return {
      totalCount: rows.length,
      totalSentBSD: valid.reduce((s, t) => s + t.amountSentBSD, 0),
      totalPaidHTG: paid.reduce((s, t) => s + t.amountToReceiveHTG, 0),
      totalFeesBSD: valid.reduce((s, t) => s + t.feeBSD, 0),
      paidCount: paid.length,
      pendingCount: pending.length,
      cancelledCount: cancelled.length,
    };
  }, [rows]);

  const handleExportTransfers = () => {
    exportToCsv(
      `rapport_transferts_${period.toLowerCase()}.csv`,
      [
        'Référence',
        'Code retrait',
        'Date',
        'Expéditeur',
        'Bénéficiaire',
        'Destination',
        'Montant BSD',
        'Frais BSD',
        'Taux appliqué',
        'Montant HTG',
        'Statut',
      ],
      rows.map((t) => [
        t.reference,
        t.pickupCode,
        formatDateTime(t.createdAt),
        t.senderName,
        t.beneficiaryName,
        `${t.destinationCommune}, ${t.destinationDepartment}`,
        t.amountSentBSD.toFixed(2),
        t.feeBSD.toFixed(2),
        t.exchangeRateApplied.toFixed(2),
        t.amountToReceiveHTG,
        t.status,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B192C]">Rapports financiers &amp; exports</h2>
          <p className="text-xs text-slate-500">
            Exportation CSV compatible Excel (UTF-8) et impression directe PDF. Données TEST uniquement.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportTransfers}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exporter CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Imprimer
          </button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {(
          [
            ['AUJOURDHUI', 'Journalier'],
            ['SEMAINE', 'Hebdomadaire'],
            ['MOIS', 'Mensuel'],
            ['TOUTES', 'Annuel / Global'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPeriod(key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
              period === key ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600 hover:text-[#0B192C]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard label="Total envoyé" value={formatMoney(summary.totalSentBSD, 'BSD')} detail={`${summary.totalCount} opérations`} accent="teal" />
        <MetricCard label="Total payé (HTG)" value={formatMoney(summary.totalPaidHTG, 'HTG')} detail={`${summary.paidCount} retraits complétés`} />
        <MetricCard label="Frais collectés" value={formatMoney(summary.totalFeesBSD, 'BSD')} detail="Revenus bruts TEST" />
        <MetricCard
          label="En attente / Annulés"
          value={`${summary.pendingCount} / ${summary.cancelledCount}`}
          detail="En cours / annulés"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0B192C]">Synthèse comptable par agence</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-medium">Agence</th>
                <th className="py-3 px-4 font-medium text-right">Envois</th>
                <th className="py-3 px-4 font-medium text-right">Volume envoyé</th>
                <th className="py-3 px-4 font-medium text-right">Frais générés</th>
                <th className="py-3 px-4 font-medium text-right">Solde BSD</th>
                <th className="py-3 px-4 font-medium text-right">Solde HTG</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.branches.map((b) => {
                const branchTx = rows.filter((t) => t.originBranchId === b.id && t.status !== TransferStatus.ANNULE);
                return (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-medium text-[#0B192C]">{b.name}</td>
                    <td className="py-3 px-4 text-right font-numeric">{branchTx.length}</td>
                    <td className="py-3 px-4 text-right font-numeric">{formatMoney(branchTx.reduce((s, t) => s + t.amountSentBSD, 0), 'BSD')}</td>
                    <td className="py-3 px-4 text-right font-numeric">{formatMoney(branchTx.reduce((s, t) => s + t.feeBSD, 0), 'BSD')}</td>
                    <td className="py-3 px-4 text-right font-numeric">{formatMoney(b.cashBalanceBSD, 'BSD')}</td>
                    <td className="py-3 px-4 text-right font-numeric">{formatMoney(b.cashBalanceHTG, 'HTG')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
