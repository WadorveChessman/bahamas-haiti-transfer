import React from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MetricCard } from '../../components/MetricCard';
import { VolumeBarChart } from '../../components/VolumeBarChart';
import { StatusText } from '../../components/StatusText';
import { formatDateTime, formatMoney, formatRate } from '../../utils/formatters';
import { TransferStatus } from '../../types';
import { LEAD_DEVELOPER } from '../../config/constants';

export const SuperAdminDashboard: React.FC = () => {
  const { state, setActivePage, currentExchangeRate } = useApp();

  const validTransfers = state.transfers.filter((t) => t.status !== TransferStatus.ANNULE);
  const totalVolumeBSD = validTransfers.reduce((s, t) => s + t.amountSentBSD, 0);
  const totalFeesBSD = validTransfers.reduce((s, t) => s + t.feeBSD, 0);
  const pendingCount = state.transfers.filter(
    (t) =>
      t.status === TransferStatus.EN_ATTENTE_DE_FINANCEMENT ||
      t.status === TransferStatus.EN_VERIFICATION ||
      t.status === TransferStatus.DISPONIBLE_AU_RETRAIT
  ).length;
  const openAlerts = state.complianceChecks.filter((c) => c.status === 'OUVERTE' || c.status === 'EN_COURS');

  const shortCityLabel = (city: string) => {
    const map: Record<string, string> = {
      'Marsh Harbour': 'Abaco',
      'Port-au-Prince': 'P-au-P',
      'Cap-Haïtien': 'Cap',
    };
    return map[city] ?? city;
  };

  const branchVolumes = state.branches.map((branch) => {
    const vol = state.transfers
      .filter((t) => t.originBranchId === branch.id || t.destinationBranchId === branch.id)
      .reduce((sum, t) => sum + t.amountSentBSD, 0);
    return {
      label: shortCityLabel(branch.city),
      value: Math.round(vol),
      sublabel: branch.country,
    };
  });

  const bsBranches = state.branches.filter((b) => b.country === 'BS');
  const htBranches = state.branches.filter((b) => b.country === 'HT');

  return (
    <div className="space-y-7">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Super Administration · {LEAD_DEVELOPER}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0B192C]">
            Vue globale de la plateforme
          </h2>
          <p className="mt-1 text-xs text-slate-500 font-numeric">
            Taux actif : {formatRate(currentExchangeRate.rate)} · Version {state.company.appVersion} · Données TEST
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActivePage('compliance')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            Alertes ({openAlerts.length})
          </button>
          <button
            type="button"
            onClick={() => setActivePage('transfers')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
          >
            Gérer les transferts
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard
          label="Volume total (TEST)"
          value={formatMoney(totalVolumeBSD, 'BSD')}
          detail={`${validTransfers.length} transferts actifs ou payés`}
          accent="teal"
        />
        <MetricCard
          label="Revenus frais collectés"
          value={formatMoney(totalFeesBSD, 'BSD')}
          detail={`${state.commissions.length} écritures de commissions`}
        />
        <MetricCard
          label="Réseau opérationnel"
          value={`${state.branches.length} agences`}
          detail={`${bsBranches.length} Bahamas · ${htBranches.length} Haïti · ${state.agents.length} agents`}
        />
        <MetricCard
          label="Clients & dossiers ouverts"
          value={`${state.customers.length} clients`}
          detail={`${pendingCount} transferts en cours`}
          accent={openAlerts.length > 0 ? 'amber' : 'default'}
        />
      </div>

      {/* Chart + Country Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-2">
            <div>
              <h3 className="text-base font-semibold text-[#0B192C]">Activité par agence</h3>
              <p className="text-xs text-slate-500">Volume cumulé en BSD (origine ou destination)</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('agencies')}
              className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
            >
              Voir la carte
            </button>
          </div>
          <VolumeBarChart data={branchVolumes} unit="BSD" />
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-base font-semibold text-[#0B192C]">Trésorerie par pays</h3>
            <p className="text-xs text-slate-500">Soldes consolidés des caisses ouvertes</p>

            <div className="mt-5 space-y-4">
              <div className="border-b border-slate-100 pb-4">
                <p className="text-xs text-slate-500">Bahamas (BS) · {bsBranches.length} agences</p>
                <p className="mt-1 font-numeric text-xl font-semibold text-[#0B192C]">
                  {formatMoney(
                    bsBranches.reduce((s, b) => s + b.cashBalanceBSD, 0),
                    'BSD'
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Haïti (HT) · {htBranches.length} agences</p>
                <p className="mt-1 font-numeric text-xl font-semibold text-[#0F766E]">
                  {formatMoney(
                    htBranches.reduce((s, b) => s + b.cashBalanceHTG, 0),
                    'HTG'
                  )}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('finance')}
            className="w-full rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Ouvrir la trésorerie
          </button>
        </div>
      </div>

      {/* Bottom Split: Pending Transfers + Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-[#0B192C]">Transactions récentes</h3>
            <button
              type="button"
              onClick={() => setActivePage('transfers')}
              className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
            >
              Tout voir
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Référence</th>
                  <th className="py-2.5 px-4 font-medium">Corridor</th>
                  <th className="py-2.5 px-4 font-medium text-right">Envoyé</th>
                  <th className="py-2.5 px-4 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.transfers.slice(0, 6).map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-numeric font-medium text-[#0B192C]">{tr.reference}</p>
                      <p className="text-slate-500 truncate max-w-[160px]">{tr.senderName}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {tr.originCity} → {tr.destinationCommune}
                    </td>
                    <td className="py-3 px-4 text-right font-numeric font-medium text-[#0B192C] whitespace-nowrap">
                      {formatMoney(tr.amountSentBSD, 'BSD')}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={tr.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-[#0B192C]">Journal d&apos;audit récent</h3>
            <button
              type="button"
              onClick={() => setActivePage('compliance')}
              className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
            >
              Audit complet
            </button>
          </div>
          <ul className="divide-y divide-slate-100">
            {state.auditLogs.slice(0, 5).map((log) => (
              <li key={log.id} className="px-6 py-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0B192C] truncate">{log.action.replace(/_/g, ' ')}</span>
                  <span className={`font-medium whitespace-nowrap ${log.result === 'REFUSE' ? 'text-red-700' : 'text-emerald-700'}`}>
                    {log.result}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-600 truncate">{log.details}</p>
                <p className="mt-1 text-[11px] text-slate-400 font-numeric">
                  {log.actorName} · {formatDateTime(log.timestamp)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
