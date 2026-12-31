import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MetricCard } from '../../components/MetricCard';
import { VolumeBarChart } from '../../components/VolumeBarChart';
import { StatusText } from '../../components/StatusText';
import { formatMoney, formatRate } from '../../utils/formatters';
import { TransferStatus } from '../../types';

export const AdminDashboard: React.FC = () => {
  const { state, currentUser, setActivePage, currentExchangeRate } = useApp();

  const sentTotalBSD = state.transfers
    .filter((t) => t.status !== TransferStatus.ANNULE)
    .reduce((s, t) => s + t.amountSentBSD, 0);
  const paidTransfers = state.transfers.filter((t) => t.status === TransferStatus.PAYE);
  const paidTotalHTG = paidTransfers.reduce((s, t) => s + t.amountToReceiveHTG, 0);
  const totalCommissionsBSD = state.commissions.reduce((s, c) => s + c.amountBSD, 0);
  const activeAgents = state.agents.filter((a) => a.status === 'ACTIF').length;

  const agencyChartData = state.branches
    .filter((b) => b.status === 'OPERATIONNELLE')
    .slice(0, 6)
    .map((b) => ({
      label: b.city,
      value: Math.round(
        state.transfers
          .filter((t) => t.originBranchId === b.id || t.payoutBranchId === b.id || t.destinationBranchId === b.id)
          .reduce((s, t) => s + t.amountSentBSD, 0)
      ),
      sublabel: b.country,
    }));

  const discrepancyAlerts = state.cashRegisters.filter((r) => r.discrepancy !== 0);

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Direction commerciale · {currentUser?.fullName}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0B192C]">
            Tableau de bord entreprise
          </h2>
          <p className="mt-1 text-xs text-slate-500 font-numeric">
            Taux corridor actif : {formatRate(currentExchangeRate.rate)}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActivePage('reports')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Rapports financiers
          </button>
          <button
            type="button"
            onClick={() => setActivePage('transfers')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
          >
            Ouvrir les transferts
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label="Montants envoyés"
          value={formatMoney(sentTotalBSD, 'BSD')}
          detail={`${state.transfers.length} transferts enregistrés`}
          accent="teal"
        />
        <MetricCard
          label="Montants payés (Haïti)"
          value={formatMoney(paidTotalHTG, 'HTG')}
          detail={`${paidTransfers.length} retraits complétés`}
        />
        <MetricCard
          label="Commissions agents"
          value={formatMoney(totalCommissionsBSD, 'BSD')}
          detail={`${activeAgents} agents actifs sur ${state.agents.length}`}
        />
        <MetricCard
          label="Écarts de caisse"
          value={`${discrepancyAlerts.length} alerte${discrepancyAlerts.length > 1 ? 's' : ''}`}
          detail={discrepancyAlerts.length > 0 ? discrepancyAlerts[0].label : 'Toutes les caisses équilibrées'}
          accent={discrepancyAlerts.length > 0 ? 'crimson' : 'default'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-semibold text-[#0B192C]">Performance des agences</h3>
          <p className="text-xs text-slate-500 mb-2">Volumes traités par ville (BSD)</p>
          <VolumeBarChart data={agencyChartData} unit="BSD" />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-[#0B192C]">Dossiers à traiter</h3>
            <button
              type="button"
              onClick={() => setActivePage('compliance')}
              className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
            >
              Conformité
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {state.transfers
              .filter(
                (t) =>
                  t.status === TransferStatus.EN_VERIFICATION ||
                  t.status === TransferStatus.SUSPENDU ||
                  t.status === TransferStatus.EN_ATTENTE_DE_FINANCEMENT
              )
              .slice(0, 5)
              .map((tr) => (
                <div key={tr.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-numeric text-xs font-semibold text-[#0B192C]">{tr.reference}</p>
                    <p className="text-xs text-slate-500 truncate">{tr.senderName} → {tr.beneficiaryName}</p>
                    <div className="mt-1">
                      <StatusText status={tr.status} />
                    </div>
                  </div>
                  <span className="font-numeric text-xs font-semibold text-[#0B192C] whitespace-nowrap">
                    {formatMoney(tr.amountSentBSD, 'BSD')}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
