import React, { useState } from 'react';
import { CheckCircle2, Lock, Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { checkPayoutEligibility } from '../../utils/transferMath';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import { StatusText } from '../../components/StatusText';
import { TransferStatus } from '../../types';

export const PayoutPage: React.FC = () => {
  const { state, processPayout, openReceipt } = useApp();
  const [lookup, setLookup] = useState('');
  const [searchedId, setSearchedId] = useState<string | null>(null);
  const [idType, setIdType] = useState('CIN_HT');
  const [idNumber, setIdNumber] = useState('');
  const [verifiedIdentity, setVerifiedIdentity] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const q = lookup.trim().toLowerCase();
    if (!q) return;
    const found = state.transfers.find(
      (t) =>
        t.reference.toLowerCase() === q ||
        t.pickupCode.toLowerCase() === q ||
        t.reference.toLowerCase().includes(q)
    );
    if (!found) {
      setSearchedId(null);
      setFeedback({ tone: 'error', text: 'Aucun transfert trouvé avec cette référence ou ce code de retrait.' });
      return;
    }
    setSearchedId(found.id);
    setVerifiedIdentity(false);
    setIdNumber('');
  };

  const transfer = searchedId ? state.transfers.find((t) => t.id === searchedId) ?? null : null;
  const eligibility = transfer ? checkPayoutEligibility(transfer) : null;

  const handleConfirmPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transfer) return;
    const res = processPayout({
      transferId: transfer.id,
      idType,
      idNumberRaw: idNumber,
      verifiedIdentity,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.message });
      return;
    }
    setFeedback({ tone: 'success', text: `Paiement validé pour ${transfer.reference}. Reçu prêt à imprimer.` });
    if (res.data) {
      openReceipt(res.data, 'RETRAIT');
    }
  };

  const readyList = state.transfers.filter((t) => t.status === TransferStatus.DISPONIBLE_AU_RETRAIT);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0B192C]">Module de retrait en Haïti</h2>
        <p className="text-xs text-slate-500">
          Vérifiez la référence ou le code de retrait, contrôlez la pièce d&apos;identité du bénéficiaire et confirmez un paiement unique.
        </p>
      </div>

      {/* Search Card */}
      <form
        onSubmit={handleLookup}
        className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="Code de retrait (ex. K7MP-42QX) ou référence (ex. LSN-2026-000101)"
            aria-label="Rechercher par code de retrait ou référence"
            className="w-full rounded-lg border border-slate-300 pl-10 pr-4 py-2.5 text-sm font-numeric focus:border-[#0F766E] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#0B192C] px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          Vérifier le transfert
        </button>
      </form>

      {feedback && (
        <div
          role="alert"
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            feedback.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Found Transfer Verification & Payout Form */}
      {transfer && eligibility && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="font-numeric text-lg font-bold text-[#0B192C]">{transfer.reference}</p>
              <p className="text-xs text-slate-500">
                Code : <span className="font-numeric font-semibold text-[#0B192C]">{transfer.pickupCode}</span> · Émis le {formatDateTime(transfer.createdAt)}
              </p>
            </div>
            <StatusText status={transfer.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-xs text-slate-500">Bénéficiaire attendu</p>
              <p className="mt-1 font-semibold text-[#0B192C]">{transfer.beneficiaryName}</p>
              <p className="font-numeric text-xs text-slate-600">{transfer.beneficiaryPhone}</p>
              <p className="text-xs text-slate-500">{transfer.destinationCommune}, {transfer.destinationDepartment}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Expéditeur</p>
              <p className="mt-1 font-medium text-[#0B192C]">{transfer.senderName}</p>
              <p className="font-numeric text-xs text-slate-600">{transfer.senderPhone}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Montant net à payer</p>
              <p className="mt-1 font-numeric text-2xl font-bold text-[#0F766E]">
                {formatMoney(transfer.amountToReceiveHTG, 'HTG')}
              </p>
              <p className="text-xs text-slate-500 font-numeric">
                (équiv. {formatMoney(transfer.amountSentBSD, 'BSD')})
              </p>
            </div>
          </div>

          {!eligibility.eligible ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-red-900 space-y-1">
                <p className="font-semibold">Paiement interdit par les règles de sécurité</p>
                <p>{eligibility.reason}</p>
                {transfer.status === TransferStatus.PAYE && (
                  <button
                    type="button"
                    onClick={() => openReceipt(transfer, 'RETRAIT')}
                    className="mt-2 inline-block underline font-medium text-red-900 cursor-pointer"
                  >
                    Consulter le reçu de retrait archivé
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirmPayout} className="rounded-lg border border-slate-200 bg-slate-50 p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B192C]">
                <Lock className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                Contrôle d&apos;identité obligatoire avant versement
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pay-id-type" className="block text-xs font-medium text-slate-700 mb-1">
                    Type de pièce d&apos;identité présentée
                  </label>
                  <select
                    id="pay-id-type"
                    value={idType}
                    onChange={(e) => setIdType(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="CIN_HT">Carte d&apos;Identification Nationale (CIN)</option>
                    <option value="PASSEPORT">Passeport valide</option>
                    <option value="PERMIS_CONDUIRE">Permis de conduire</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pay-id-num" className="block text-xs font-medium text-slate-700 mb-1">
                    Numéro de la pièce (masqué à l&apos;archivage)
                  </label>
                  <input
                    id="pay-id-num"
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder="ex. 001-234-567-8"
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-numeric"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedIdentity}
                  onChange={(e) => setVerifiedIdentity(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F766E]"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  Je certifie avoir vérifié la correspondance exacte du nom complet, du numéro de téléphone et de la pièce d&apos;identité officielle du bénéficiaire.
                </span>
              </label>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0D625C] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirmer le paiement définitif
              </button>
            </form>
          )}
        </div>
      )}

      {/* Available Queue for Quick Selection */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0B192C]">
            Transferts prêts au retrait ({readyList.length})
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {readyList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Aucun transfert actuellement en attente de retrait.
            </div>
          ) : (
            readyList.map((t) => (
              <div key={t.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                <div>
                  <p className="font-numeric text-xs font-semibold text-[#0B192C]">
                    {t.reference} · {t.pickupCode}
                  </p>
                  <p className="text-xs text-slate-600">
                    {t.beneficiaryName} · {t.destinationCommune}, {t.destinationDepartment}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-numeric text-xs font-semibold text-[#0F766E]">
                    {formatMoney(t.amountToReceiveHTG, 'HTG')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLookup(t.pickupCode);
                      setSearchedId(t.id);
                      setFeedback(null);
                      setVerifiedIdentity(false);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Ouvrir
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
