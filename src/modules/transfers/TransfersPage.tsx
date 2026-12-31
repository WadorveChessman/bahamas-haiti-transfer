import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Printer, Search, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { Transfer, TransferStatus, UserRole } from '../../types';
import { filterTransfers, hasPermission } from '../../utils/transferMath';
import { formatDateTime, formatMoney, formatRate } from '../../utils/formatters';
import { StatusText } from '../../components/StatusText';
import { NewTransferModal } from './NewTransferModal';

export const TransfersPage: React.FC = () => {
  const {
    state,
    currentUser,
    globalSearch,
    setGlobalSearch,
    confirmFunding,
    updateTransferStatus,
    openReceipt,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<TransferStatus | 'TOUS'>('TOUS');
  const [datePreset, setDatePreset] = useState<'TOUTES' | 'AUJOURDHUI' | 'SEMAINE' | 'MOIS'>('TOUTES');
  const [branchFilter, setBranchFilter] = useState<string | 'TOUTES'>('TOUTES');
  const [newOpen, setNewOpen] = useState(false);
  const [selected, setSelected] = useState<Transfer | null>(null);
  const [fundingRef, setFundingRef] = useState('');
  const [fundingChannel, setFundingChannel] = useState('Espèces guichet (TEST)');
  const [statusReason, setStatusReason] = useState('');
  const [detailError, setDetailError] = useState<string | null>(null);

  const scopedTransfers = useMemo(() => {
    if (!currentUser) return [];
    const base =
      currentUser.role === UserRole.AGENT && currentUser.branchId
        ? state.transfers.filter(
            (t) =>
              t.originBranchId === currentUser.branchId ||
              t.destinationBranchId === currentUser.branchId ||
              t.payoutBranchId === currentUser.branchId
          )
        : state.transfers;

    return filterTransfers(base, {
      query: globalSearch,
      status: statusFilter,
      branchId: branchFilter,
      datePreset,
    });
  }, [state.transfers, currentUser, globalSearch, statusFilter, branchFilter, datePreset]);

  const activeSelected = selected
    ? state.transfers.find((t) => t.id === selected.id) ?? selected
    : null;

  const handleConfirmFunding = () => {
    if (!activeSelected) return;
    setDetailError(null);
    const res = confirmFunding(activeSelected.id, fundingChannel, fundingRef);
    if (!res.ok) setDetailError(res.message);
    else setFundingRef('');
  };

  const handleAdminStatus = (next: TransferStatus) => {
    if (!activeSelected) return;
    setDetailError(null);
    const res = updateTransferStatus(activeSelected.id, next, statusReason);
    if (!res.ok) setDetailError(res.message);
    else setStatusReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B192C]">Gestion des transferts</h2>
          <p className="text-xs text-slate-500 font-numeric">
            {scopedTransfers.length} transaction{scopedTransfers.length > 1 ? 's' : ''} affichée{scopedTransfers.length > 1 ? 's' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nouveau transfert
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Référence, code retrait, nom, téléphone..."
            aria-label="Filtrer les transferts"
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TransferStatus | 'TOUS')}
            aria-label="Filtrer par statut"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="TOUS">Tous les statuts</option>
            {Object.values(TransferStatus).map((st) => (
              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as typeof datePreset)}
            aria-label="Filtrer par période"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="TOUTES">Toutes dates</option>
            <option value="AUJOURDHUI">Aujourd&apos;hui</option>
            <option value="SEMAINE">7 derniers jours</option>
            <option value="MOIS">30 derniers jours</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-label="Filtrer par agence"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="TOUTES">Toutes agences</option>
            {state.branches.map((b) => (
              <option key={b.id} value={b.id}>{b.city}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {scopedTransfers.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">Aucun transfert ne correspond aux critères.</p>
            <button
              type="button"
              onClick={() => {
                setGlobalSearch('');
                setStatusFilter('TOUS');
                setDatePreset('TOUTES');
                setBranchFilter('TOUTES');
              }}
              className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-medium">Référence / Code</th>
                  <th className="py-3 px-4 font-medium">Expéditeur</th>
                  <th className="py-3 px-4 font-medium">Bénéficiaire</th>
                  <th className="py-3 px-4 font-medium text-right">Envoyé (BSD)</th>
                  <th className="py-3 px-4 font-medium text-right">À recevoir (HTG)</th>
                  <th className="py-3 px-4 font-medium">Statut</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedTransfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-numeric font-semibold text-[#0B192C]">{tr.reference}</p>
                      <p className="font-numeric text-[11px] text-slate-500">{tr.pickupCode}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0B192C]">{tr.senderName}</p>
                      <p className="text-[11px] text-slate-500">{tr.originCity}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0B192C]">{tr.beneficiaryName}</p>
                      <p className="text-[11px] text-slate-500">{tr.destinationCommune}, {tr.destinationDepartment}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-numeric font-medium text-[#0B192C] whitespace-nowrap">
                      {formatMoney(tr.amountSentBSD, 'BSD')}
                    </td>
                    <td className="py-3 px-4 text-right font-numeric font-medium text-[#0F766E] whitespace-nowrap">
                      {formatMoney(tr.amountToReceiveHTG, 'HTG')}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={tr.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(tr);
                          setDetailError(null);
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transfer Detail Slide-Over */}
      {activeSelected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-label={`Détails du transfert ${activeSelected.reference}`}
        >
          <div className="flex h-full w-full max-w-lg flex-col bg-white border-l border-slate-200 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-numeric text-sm font-semibold text-[#0B192C]">{activeSelected.reference}</p>
                <p className="text-xs text-slate-500">Code : <span className="font-numeric font-semibold text-[#0B192C]">{activeSelected.pickupCode}</span></p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fermer les détails"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-center justify-between">
                <StatusText status={activeSelected.status} />
                <button
                  type="button"
                  onClick={() => openReceipt(activeSelected, activeSelected.status === TransferStatus.PAYE ? 'RETRAIT' : 'ENVOI')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Reçu PDF
                </button>
              </div>

              {activeSelected.complianceFlag && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <strong>Alerte conformité :</strong> {activeSelected.complianceFlag}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-xs border-t border-b border-slate-200 py-4">
                <div>
                  <p className="text-slate-500">Montant envoyé</p>
                  <p className="mt-0.5 font-numeric text-sm font-semibold text-[#0B192C]">{formatMoney(activeSelected.amountSentBSD, 'BSD')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Montant à recevoir</p>
                  <p className="mt-0.5 font-numeric text-sm font-semibold text-[#0F766E]">{formatMoney(activeSelected.amountToReceiveHTG, 'HTG')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Frais</p>
                  <p className="mt-0.5 font-numeric text-slate-800">{formatMoney(activeSelected.feeBSD, 'BSD')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Taux figé</p>
                  <p className="mt-0.5 font-numeric text-slate-800">{formatRate(activeSelected.exchangeRateApplied)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Financement confirmé</p>
                  <p className="mt-0.5 font-medium text-slate-800">
                    {activeSelected.fundingConfirmed ? `Oui · ${activeSelected.fundingReference ?? ''}` : 'Non confirmé'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Agent créateur</p>
                  <p className="mt-0.5 text-slate-800">{activeSelected.createdByName}</p>
                </div>
              </div>

              {/* Controlled Funding Confirmation Action */}
              {activeSelected.status === TransferStatus.EN_ATTENTE_DE_FINANCEMENT && !activeSelected.fundingConfirmed && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-[#0B192C]">Confirmation de réception des fonds</h3>
                  <select
                    value={fundingChannel}
                    onChange={(e) => setFundingChannel(e.target.value)}
                    aria-label="Canal de réception des fonds"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option>Espèces guichet (TEST)</option>
                    <option>Virement bancaire (TEST)</option>
                    <option>Dépôt vérifié (TEST)</option>
                  </select>
                  <input
                    type="text"
                    value={fundingRef}
                    onChange={(e) => setFundingRef(e.target.value)}
                    placeholder="Référence du dépôt (ex. DEP-NAS-9921)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-numeric"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmFunding}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Confirmer le financement
                  </button>
                </div>
              )}

              {/* Admin / SuperAdmin Actions */}
              {currentUser &&
                hasPermission(currentUser.role, 'canCancelOrSuspend') &&
                activeSelected.status !== TransferStatus.PAYE &&
                activeSelected.status !== TransferStatus.ANNULE && (
                  <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-semibold text-[#0B192C]">Actions direction (traçables)</h3>
                    <input
                      type="text"
                      value={statusReason}
                      onChange={(e) => setStatusReason(e.target.value)}
                      placeholder="Motif obligatoire pour suspension ou annulation..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      {activeSelected.status !== TransferStatus.SUSPENDU && (
                        <button
                          type="button"
                          onClick={() => handleAdminStatus(TransferStatus.SUSPENDU)}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 cursor-pointer"
                        >
                          Suspendre
                        </button>
                      )}
                      {activeSelected.fundingConfirmed && activeSelected.status !== TransferStatus.DISPONIBLE_AU_RETRAIT && (
                        <button
                          type="button"
                          onClick={() => handleAdminStatus(TransferStatus.DISPONIBLE_AU_RETRAIT)}
                          className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 cursor-pointer"
                        >
                          Libérer au retrait
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAdminStatus(TransferStatus.ANNULE)}
                        className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}

              {detailError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {detailError}
                </div>
              )}

              {/* Lifecycle History */}
              <div>
                <h3 className="text-xs font-semibold text-[#0B192C] mb-3">Historique immuable</h3>
                <ol className="space-y-3 border-l border-slate-200 pl-4 ml-1">
                  {activeSelected.history.map((ev) => (
                    <li key={ev.id} className="text-xs">
                      <p className="font-semibold text-[#0B192C]">{ev.toStatus.replace(/_/g, ' ')}</p>
                      <p className="text-slate-600">{ev.note}</p>
                      <p className="font-numeric text-[11px] text-slate-400">
                        {ev.actorName} · {formatDateTime(ev.timestamp)}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {newOpen && <NewTransferModal onClose={() => setNewOpen(false)} />}
    </div>
  );
};
