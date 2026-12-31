import React, { useState } from 'react';
import { ArrowDownLeft, Plus } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MetricCard } from '../../components/MetricCard';
import { StatusText } from '../../components/StatusText';
import { formatDateTime, formatMoney, formatRate } from '../../utils/formatters';
import { TransferStatus } from '../../types';
import { NewTransferModal } from '../../modules/transfers/NewTransferModal';

export const AgentDashboard: React.FC = () => {
  const { state, currentUser, currentAgent, setActivePage, currentExchangeRate, openReceipt } = useApp();
  const [newTransferOpen, setNewTransferOpen] = useState(false);

  const branch = state.branches.find((b) => b.id === currentUser?.branchId);
  const myRegister = state.cashRegisters.find((r) => r.branchId === currentUser?.branchId);
  const isHaitiAgent = currentUser?.country === 'HT';

  const branchTransfers = state.transfers.filter(
    (t) =>
      t.originBranchId === currentUser?.branchId ||
      t.destinationBranchId === currentUser?.branchId ||
      t.payoutBranchId === currentUser?.branchId
  );

  const todayStr = new Date().toDateString();
  const createdToday = branchTransfers.filter((t) => new Date(t.createdAt).toDateString() === todayStr).length;
  const paidToday = branchTransfers.filter(
    (t) => t.status === TransferStatus.PAYE && t.paidAt && new Date(t.paidAt).toDateString() === todayStr
  ).length;
  const pendingCount = branchTransfers.filter(
    (t) =>
      t.status === TransferStatus.EN_ATTENTE_DE_FINANCEMENT ||
      t.status === TransferStatus.DISPONIBLE_AU_RETRAIT
  ).length;
  const myCommissions = state.commissions
    .filter((c) => c.agentId === (currentAgent?.id ?? currentUser?.id))
    .reduce((s, c) => s + c.amountBSD, 0);

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {branch?.name ?? 'Agence affectée'} · {currentAgent?.agentCode ?? 'AGENT'}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0B192C]">
            Bonjour, {currentUser?.fullName}
          </h2>
          <p className="mt-1 text-xs text-slate-500 font-numeric">
            Taux du jour : {formatRate(currentExchangeRate.rate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isHaitiAgent ? (
            <button
              type="button"
              onClick={() => setActivePage('payout')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
            >
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              Effectuer un retrait
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setNewTransferOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouveau transfert
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Solde de caisse"
          value={
            myRegister
              ? formatMoney(myRegister.currentBalance, myRegister.currency)
              : branch?.country === 'HT'
                ? formatMoney(branch.cashBalanceHTG, 'HTG')
                : formatMoney(branch?.cashBalanceBSD ?? 0, 'BSD')
          }
          detail={myRegister?.label ?? 'Caisse locale'}
          accent="teal"
        />
        <MetricCard
          label="Envois aujourd'hui"
          value={String(createdToday)}
          detail={`${branchTransfers.length} opérations au total`}
        />
        <MetricCard
          label="Payés aujourd'hui"
          value={String(paidToday)}
          detail={`${pendingCount} en attente de traitement`}
        />
        <MetricCard
          label="Mes commissions"
          value={formatMoney((currentAgent?.commissionBalanceBSD ?? 0) + myCommissions, 'BSD')}
          detail="Solde cumulé agence"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-[#0B192C]">Dernières opérations de votre agence</h3>
          <button
            type="button"
            onClick={() => setActivePage('transfers')}
            className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
          >
            Voir tout
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {branchTransfers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucune opération enregistrée dans votre agence pour le moment.
            </div>
          ) : (
            branchTransfers.slice(0, 8).map((tr) => (
              <div
                key={tr.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-numeric text-xs font-semibold text-[#0B192C]">
                      {tr.reference}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <StatusText status={tr.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {tr.senderName} → {tr.beneficiaryName} ({tr.destinationCommune})
                  </p>
                  <p className="mt-0.5 font-numeric text-[11px] text-slate-400">
                    {formatDateTime(tr.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="font-numeric text-xs font-semibold text-[#0B192C]">
                      {formatMoney(tr.amountSentBSD, 'BSD')}
                    </p>
                    <p className="font-numeric text-[11px] text-[#0F766E]">
                      {formatMoney(tr.amountToReceiveHTG, 'HTG')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openReceipt(tr, tr.status === TransferStatus.PAYE ? 'RETRAIT' : 'ENVOI')}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    Reçu
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {newTransferOpen && <NewTransferModal onClose={() => setNewTransferOpen(false)} />}
    </div>
  );
};
