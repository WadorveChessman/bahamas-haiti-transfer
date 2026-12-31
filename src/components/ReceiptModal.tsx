import React from 'react';
import { ArrowRightLeft, Printer, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatDateTime, formatMoney, formatRate } from '../utils/formatters';
import { ID_DOCUMENT_LABELS, TRANSFER_STATUS_META } from '../config/constants';

export const ReceiptModal: React.FC = () => {
  const { receiptModal, closeReceipt, state } = useApp();
  if (!receiptModal) return null;

  const { transfer, mode } = receiptModal;
  const originBranch = state.branches.find((b) => b.id === transfer.originBranchId);
  const payoutBranch = state.branches.find(
    (b) => b.id === (transfer.payoutBranchId ?? transfer.destinationBranchId)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="receipt-printable w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <span className="text-xs font-medium text-slate-500">
            {mode === 'ENVOI' ? 'Reçu officiel d\'envoi' : 'Reçu officiel de retrait'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Imprimer / PDF
            </button>
            <button
              type="button"
              onClick={closeReceipt}
              aria-label="Fermer le reçu"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B192C] text-white">
                  <ArrowRightLeft className="h-4 w-4 text-teal-400" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="receipt-title" className="text-lg font-bold text-[#0B192C]">
                    {state.company.commercialName}
                  </h2>
                  <p className="text-xs text-slate-500">{state.company.tagline}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {mode === 'ENVOI'
                  ? `${originBranch?.name ?? 'Agence Bahamas'} · ${originBranch?.address ?? ''}`
                  : `${payoutBranch?.name ?? 'Agence Haïti'} · ${payoutBranch?.address ?? ''}`}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-slate-500">
                {mode === 'ENVOI' ? 'REÇU D\'ENVOI' : 'REÇU DE RETRAIT'}
              </p>
              <p className="mt-0.5 font-numeric text-sm font-semibold text-[#0B192C]">
                {transfer.reference}
              </p>
              <p className="mt-1 text-xs text-amber-700 font-medium">
                Environnement TEST — Valeur non réelle
              </p>
            </div>
          </div>

          {/* Code & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 border border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Code de retrait sécurisé</p>
              <p className="mt-1 font-numeric text-lg font-semibold tracking-wider text-[#0B192C]">
                {transfer.pickupCode}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Statut de la transaction</p>
              <p className="mt-1 text-sm font-semibold text-[#0F766E]">
                {TRANSFER_STATUS_META[transfer.status].label}
              </p>
              <p className="text-xs text-slate-500 font-numeric">
                {formatDateTime(mode === 'RETRAIT' && transfer.paidAt ? transfer.paidAt : transfer.createdAt)}
              </p>
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">Expéditeur</p>
              <p className="font-semibold text-[#0B192C]">{transfer.senderName}</p>
              <p className="font-numeric text-xs text-slate-600">{transfer.senderPhone}</p>
              <p className="text-xs text-slate-500">{transfer.originCity}, Bahamas</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">Bénéficiaire</p>
              <p className="font-semibold text-[#0B192C]">{transfer.beneficiaryName}</p>
              <p className="font-numeric text-xs text-slate-600">{transfer.beneficiaryPhone}</p>
              <p className="text-xs text-slate-500">
                {transfer.destinationCommune}, {transfer.destinationDepartment}, Haïti
              </p>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="border-t border-b border-slate-200 py-4 space-y-2.5 text-sm">
            {mode === 'ENVOI' ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Montant envoyé</span>
                  <span className="font-numeric font-medium text-[#0B192C]">
                    {formatMoney(transfer.amountSentBSD, 'BSD')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Frais de transfert</span>
                  <span className="font-numeric font-medium text-[#0B192C]">
                    {formatMoney(transfer.feeBSD, 'BSD')}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <span className="font-medium text-[#0B192C]">Total encaissé</span>
                  <span className="font-numeric font-semibold text-[#0B192C]">
                    {formatMoney(transfer.totalChargedBSD, 'BSD')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Taux appliqué (figé)</span>
                  <span className="font-numeric text-xs text-slate-700">
                    {formatRate(transfer.exchangeRateApplied)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                  <span className="font-semibold text-[#0B192C]">Montant à recevoir en Haïti</span>
                  <span className="font-numeric text-lg font-semibold text-[#0F766E]">
                    {formatMoney(transfer.amountToReceiveHTG, 'HTG')}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Montant payé au bénéficiaire</span>
                  <span className="font-numeric text-lg font-semibold text-[#0F766E]">
                    {formatMoney(transfer.amountToReceiveHTG, 'HTG')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Pièce vérifiée</span>
                  <span className="font-numeric text-xs text-slate-800">
                    {ID_DOCUMENT_LABELS[transfer.payoutIdType ?? ''] ?? transfer.payoutIdType ?? 'Pièce valide'} · {transfer.payoutIdNumberMasked ?? '••••'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Agent payeur</span>
                  <span className="text-slate-800 font-medium">
                    {transfer.payoutAgentName ?? 'Agent autorisé'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Confirmation</span>
                  <span className="font-medium text-emerald-700">
                    Paiement unique enregistré et archivé
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Footer Contact & Signatures */}
          <div className="grid grid-cols-2 gap-6 pt-2 text-xs text-slate-500">
            <div>
              <p className="font-medium text-slate-700">Signature agent</p>
              <div className="mt-6 border-b border-dashed border-slate-300" />
            </div>
            <div>
              <p className="font-medium text-slate-700">
                {mode === 'ENVOI' ? 'Signature expéditeur' : 'Signature bénéficiaire'}
              </p>
              <div className="mt-6 border-b border-dashed border-slate-300" />
            </div>
          </div>

          <div className="pt-2 text-center text-[11px] text-slate-500 space-y-1">
            <p>
              Support Bahamas : {state.company.supportPhoneBS} · Support Haïti : {state.company.supportPhoneHT}
            </p>
            <p>
              Document généré en mode TEST à des fins de démonstration — ne constitue pas un reçu bancaire réel.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
