import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { HAITI_DEPARTMENTS } from '../../config/constants';
import { calculateTransferQuote } from '../../utils/transferMath';
import { formatMoney, formatRate } from '../../utils/formatters';

interface NewTransferModalProps {
  onClose: () => void;
}

export const NewTransferModal: React.FC<NewTransferModalProps> = ({ onClose }) => {
  const { state, currentExchangeRate, createTransfer, openReceipt } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [senderId, setSenderId] = useState(state.customers[0]?.id ?? '');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryPhone, setBeneficiaryPhone] = useState('');
  const [department, setDepartment] = useState('Ouest');
  const [commune, setCommune] = useState('Port-au-Prince');
  const [destBranchId, setDestBranchId] = useState(
    state.branches.find((b) => b.country === 'HT')?.id ?? ''
  );
  const [amountInput, setAmountInput] = useState('200');
  const [confirmFundingNow, setConfirmFundingNow] = useState(false);
  const [fundingChannel, setFundingChannel] = useState('Espèces guichet (TEST)');
  const [fundingRef, setFundingRef] = useState('');
  const [error, setError] = useState<string | null>(null);

  const haitiBranches = state.branches.filter((b) => b.country === 'HT');
  const communes = HAITI_DEPARTMENTS[department] ?? ['Port-au-Prince'];

  const amountNum = Number(amountInput);
  const quote = useMemo(() => {
    try {
      return calculateTransferQuote(
        amountNum,
        state.feeTiers,
        currentExchangeRate.rate,
        state.company.agentCommissionSharePct
      );
    } catch {
      return null;
    }
  }, [amountNum, state.feeTiers, currentExchangeRate.rate, state.company.agentCommissionSharePct]);

  const selectedSender = state.customers.find((c) => c.id === senderId);

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!senderId) {
        setError('Veuillez sélectionner un expéditeur.');
        return;
      }
      if (!beneficiaryName.trim() || !beneficiaryPhone.trim()) {
        setError('Veuillez renseigner le nom complet et le téléphone du bénéficiaire.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!quote || quote.amountSentBSD <= 0) {
        setError('Veuillez saisir un montant BSD valide.');
        return;
      }
      if (quote.amountSentBSD > state.company.defaultTransferLimitBSD) {
        setError(`Le montant dépasse le plafond autorisé de ${state.company.defaultTransferLimitBSD} BSD.`);
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== 3) return;
    setError(null);
    if (confirmFundingNow && !fundingRef.trim()) {
      setError('Veuillez saisir une référence de confirmation des fonds.');
      return;
    }
    const res = createTransfer({
      senderId,
      beneficiaryName,
      beneficiaryPhone,
      destinationDepartment: department,
      destinationCommune: commune,
      destinationBranchId: destBranchId || null,
      amountBSD: amountNum,
      confirmFundingImmediately: confirmFundingNow,
      fundingChannel,
      fundingReference: fundingRef,
    });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    onClose();
    if (res.data) {
      openReceipt(res.data, 'ENVOI');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-transfer-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="new-transfer-title" className="text-base font-semibold text-[#0B192C]">
              Nouveau transfert international (BSD → HTG)
            </h2>
            <p className="text-xs text-slate-500">
              Étape {step} sur 3 · Taux verrouillé : {formatRate(currentExchangeRate.rate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire de transfert"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="nt-sender" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Expéditeur (Bahamas)
                </label>
                <select
                  id="nt-sender"
                  value={senderId}
                  onChange={(e) => setSenderId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0B192C] focus:border-[#0F766E] focus:outline-none"
                >
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName} · {c.phone} ({c.verificationStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label htmlFor="nt-ben-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nom complet du bénéficiaire
                  </label>
                  <input
                    id="nt-ben-name"
                    type="text"
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    placeholder="ex. Nadine Joseph"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="nt-ben-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Téléphone du bénéficiaire (Haïti)
                  </label>
                  <input
                    id="nt-ben-phone"
                    type="tel"
                    value={beneficiaryPhone}
                    onChange={(e) => setBeneficiaryPhone(e.target.value)}
                    placeholder="+509 3700-0000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="nt-dept" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Département
                  </label>
                  <select
                    id="nt-dept"
                    value={department}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDepartment(next);
                      setCommune((HAITI_DEPARTMENTS[next] ?? [''])[0]);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                  >
                    {Object.keys(HAITI_DEPARTMENTS).map((dep) => (
                      <option key={dep} value={dep}>{dep}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="nt-commune" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Commune
                  </label>
                  <select
                    id="nt-commune"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                  >
                    {communes.map((com) => (
                      <option key={com} value={com}>{com}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="nt-branch" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Agence de retrait souhaitée
                  </label>
                  <select
                    id="nt-branch"
                    value={destBranchId}
                    onChange={(e) => setDestBranchId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                  >
                    {haitiBranches.map((b) => (
                      <option key={b.id} value={b.id}>{b.city} ({b.code})</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label htmlFor="nt-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Montant à envoyer (BSD)
                </label>
                <input
                  id="nt-amount"
                  type="number"
                  min={1}
                  step="0.01"
                  max={state.company.defaultTransferLimitBSD}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-3 font-numeric text-xl font-semibold text-[#0B192C] focus:border-[#0F766E] focus:outline-none"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Plafond unitaire : {formatMoney(state.company.defaultTransferLimitBSD, 'BSD')} · Seuil alerte AML : {formatMoney(state.company.amlAlertThresholdBSD, 'BSD')}
                </p>
              </div>

              {quote && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tranche tarifaire</span>
                    <span className="text-xs font-medium text-slate-700">{quote.matchedTierLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Frais de transfert</span>
                    <span className="font-numeric font-medium text-[#0B192C]">{formatMoney(quote.feeBSD, 'BSD')}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2">
                    <span className="font-medium text-[#0B192C]">Total à encaisser</span>
                    <span className="font-numeric font-semibold text-[#0B192C]">{formatMoney(quote.totalChargedBSD, 'BSD')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Taux appliqué</span>
                    <span className="font-numeric text-xs text-slate-700">{formatRate(quote.exchangeRate)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-3">
                    <span className="font-semibold text-[#0B192C]">Le bénéficiaire recevra</span>
                    <span className="font-numeric text-xl font-semibold text-[#0F766E]">
                      {formatMoney(quote.amountToReceiveHTG, 'HTG')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && quote && (
            <div className="space-y-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Expéditeur</span>
                  <span className="font-medium text-[#0B192C]">
                    {selectedSender ? `${selectedSender.firstName} ${selectedSender.lastName}` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Bénéficiaire</span>
                  <span className="font-medium text-[#0B192C]">{beneficiaryName} ({commune}, {department})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Montant total encaissé</span>
                  <span className="font-numeric font-semibold text-[#0B192C]">{formatMoney(quote.totalChargedBSD, 'BSD')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Montant à recevoir en Haïti</span>
                  <span className="font-numeric font-semibold text-[#0F766E]">{formatMoney(quote.amountToReceiveHTG, 'HTG')}</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmFundingNow}
                    onChange={(e) => setConfirmFundingNow(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    <strong>Confirmer la réception effective des fonds maintenant (TEST).</strong> Si décoché, le transfert sera créé au statut <em>Attente financement</em> et ne pourra pas être payé en Haïti avant confirmation.
                  </span>
                </label>

                {confirmFundingNow && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label htmlFor="nt-channel" className="block text-xs font-medium text-slate-700 mb-1">
                        Canal de réception
                      </label>
                      <select
                        id="nt-channel"
                        value={fundingChannel}
                        onChange={(e) => setFundingChannel(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option>Espèces guichet (TEST)</option>
                        <option>Virement bancaire (TEST)</option>
                        <option>Dépôt vérifié (TEST)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="nt-fref" className="block text-xs font-medium text-slate-700 mb-1">
                        Référence du dépôt
                      </label>
                      <input
                        id="nt-fref"
                        type="text"
                        value={fundingRef}
                        onChange={(e) => setFundingRef(e.target.value)}
                        placeholder="ex. DEP-NAS-9940"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-numeric"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Précédent
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
            )}

            {step < 3 ? (
              <button
                key="wizard-next"
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B192C] px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Continuer
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                key="wizard-submit"
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Enregistrer le transfert
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
