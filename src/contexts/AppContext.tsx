import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  Agent,
  AppNotification,
  AppPage,
  Branch,
  CashMovement,
  CompanySettings,
  Complaint,
  ComplianceStatus,
  Customer,
  FeeTier,
  PlatformState,
  Profile,
  Transfer,
  TransferStatus,
  UserRole,
} from '../types';
import { createInitialTestState } from '../services/seedData';
import {
  calculateTransferQuote,
  checkPayoutEligibility,
  evaluateComplianceRisk,
  generatePickupCode,
  generateTransferReference,
  hasPermission,
  maskDocumentNumber,
  roundCurrency,
} from '../utils/transferMath';
import { ACTIVE_ENVIRONMENT, isSupabaseConfigured } from '../config/supabase';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export interface NewTransferInput {
  senderId: string;
  beneficiaryName: string;
  beneficiaryPhone: string;
  destinationDepartment: string;
  destinationCommune: string;
  destinationBranchId: string | null;
  amountBSD: number;
  confirmFundingImmediately?: boolean;
  fundingChannel?: string;
  fundingReference?: string;
}

interface ActionResult<T = void> {
  ok: boolean;
  message: string;
  data?: T;
}

interface AppContextValue {
  state: PlatformState;
  currentUser: Profile | null;
  currentAgent: Agent | null;
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  loginAttemptsLeft: number;
  isLockedOut: boolean;
  environment: 'TEST' | 'PRODUCTION';
  supabaseReady: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  currentExchangeRate: { id: string; rate: number };
  receiptModal: { transfer: Transfer; mode: 'ENVOI' | 'RETRAIT' } | null;
  openReceipt: (transfer: Transfer, mode: 'ENVOI' | 'RETRAIT') => void;
  closeReceipt: () => void;
  loginByEmail: (email: string, password: string) => ActionResult<Profile>;
  quickDemoLogin: (profileId: string) => void;
  logout: () => void;
  createTransfer: (input: NewTransferInput) => ActionResult<Transfer>;
  confirmFunding: (transferId: string, channel: string, reference: string) => ActionResult<Transfer>;
  processPayout: (params: {
    transferId: string;
    idType: string;
    idNumberRaw: string;
    verifiedIdentity: boolean;
  }) => ActionResult<Transfer>;
  updateTransferStatus: (transferId: string, target: TransferStatus, reason: string) => ActionResult<Transfer>;
  addCustomer: (customer: Omit<Customer, 'id' | 'customerCode' | 'totalSentBSD' | 'transferCount' | 'createdAt'>) => ActionResult<Customer>;
  verifyCustomer: (customerId: string) => ActionResult;
  addBranch: (branch: Omit<Branch, 'id' | 'createdAt'>) => ActionResult<Branch>;
  updateBranchStatus: (branchId: string, status: Branch['status']) => ActionResult;
  addAgent: (params: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    branchId: string;
    roleLabel: string;
    permissions: Agent['permissions'];
  }) => ActionResult<Agent>;
  toggleAgentStatus: (agentId: string) => ActionResult;
  addExchangeRate: (rate: number, note: string) => ActionResult;
  updateFeeTier: (tierId: string, flatFeeBSD: number, percentFee: number, isActive: boolean) => ActionResult;
  recordCashMovement: (params: {
    registerId: string;
    type: CashMovement['type'];
    amount: number;
    description: string;
    reference: string;
  }) => ActionResult;
  updateComplianceStatus: (checkId: string, status: ComplianceStatus, note: string) => ActionResult;
  addComplaint: (params: Omit<Complaint, 'id' | 'ticketCode' | 'status' | 'createdAt'>) => ActionResult;
  updateComplaintStatus: (id: string, status: Complaint['status'], resolution?: string) => ActionResult;
  updateCompanySettings: (patch: Partial<CompanySettings>) => ActionResult;
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlatformState>(() => createInitialTestState());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [receiptModal, setReceiptModal] = useState<{ transfer: Transfer; mode: 'ENVOI' | 'RETRAIT' } | null>(null);

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(
    () => state.profiles.find((p) => p.id === currentUserId) ?? null,
    [state.profiles, currentUserId]
  );

  const currentAgent = useMemo(
    () => (currentUser ? state.agents.find((a) => a.profileId === currentUser.id) ?? null : null),
    [state.agents, currentUser]
  );

  const currentExchangeRate = useMemo(() => {
    const active = state.exchangeRates.find((r) => r.isCurrent) ?? state.exchangeRates[state.exchangeRates.length - 1];
    return { id: active.id, rate: active.rate };
  }, [state.exchangeRates]);

  const isLockedOut = failedAttempts >= state.company.maxLoginAttempts;
  const loginAttemptsLeft = Math.max(0, state.company.maxLoginAttempts - failedAttempts);

  const appendAudit = (
    prev: PlatformState,
    actor: Profile,
    action: string,
    entityType: string,
    entityId: string,
    result: 'SUCCES' | 'REFUSE' | 'ERREUR',
    details: string,
    oldValues?: Record<string, unknown>,
    newValues?: Record<string, unknown>
  ) => [
    {
      id: makeId('aud'),
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action,
      entityType,
      entityId,
      oldValues,
      newValues,
      result,
      details,
      timestamp: new Date().toISOString(),
    },
    ...prev.auditLogs,
  ];

  const appendNotification = (
    prev: PlatformState,
    notif: Omit<AppNotification, 'id' | 'readBy' | 'createdAt'>
  ) => [
    {
      ...notif,
      id: makeId('not'),
      readBy: [],
      createdAt: new Date().toISOString(),
    },
    ...prev.notifications,
  ];

  const loginByEmail = useCallback(
    (email: string, password: string): ActionResult<Profile> => {
      if (failedAttempts >= state.company.maxLoginAttempts) {
        return { ok: false, message: 'Compte temporairement verrouillé après trop de tentatives.' };
      }
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password.trim()) {
        return { ok: false, message: 'Veuillez saisir votre identifiant et votre mot de passe.' };
      }
      const matched = state.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
      if (!matched || password.length < 4) {
        setFailedAttempts((n) => n + 1);
        return { ok: false, message: 'Identifiants invalides (en mode TEST, utilisez les accès rapides ci-dessous).' };
      }
      if (matched.status !== 'ACTIF') {
        return { ok: false, message: 'Ce compte est actuellement suspendu par la direction.' };
      }
      setFailedAttempts(0);
      setCurrentUserId(matched.id);
      setActivePage('dashboard');
      pushToast('success', `Session ouverte — ${matched.fullName}`);
      return { ok: true, message: 'Connexion réussie.', data: matched };
    },
    [failedAttempts, state.company.maxLoginAttempts, state.profiles, pushToast]
  );

  const quickDemoLogin = useCallback(
    (profileId: string) => {
      const matched = state.profiles.find((p) => p.id === profileId);
      if (!matched) return;
      if (matched.status !== 'ACTIF') {
        pushToast('error', 'Ce compte est suspendu.');
        return;
      }
      setFailedAttempts(0);
      setCurrentUserId(matched.id);
      setActivePage('dashboard');
      pushToast('info', `Mode TEST actif : ${matched.fullName}`);
    },
    [state.profiles, pushToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    setReceiptModal(null);
    setGlobalSearch('');
    setActivePage('dashboard');
  }, []);

  const createTransfer = useCallback(
    (input: NewTransferInput): ActionResult<Transfer> => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const sender = state.customers.find((c) => c.id === input.senderId);
      if (!sender) return { ok: false, message: 'Expéditeur introuvable.' };
      if (!input.beneficiaryName.trim() || !input.beneficiaryPhone.trim()) {
        return { ok: false, message: 'Le nom et le téléphone du bénéficiaire sont obligatoires.' };
      }
      if (input.amountBSD <= 0 || input.amountBSD > state.company.defaultTransferLimitBSD) {
        return {
          ok: false,
          message: `Le montant doit être compris entre 1 et ${state.company.defaultTransferLimitBSD} BSD.`,
        };
      }

      const originBranchId =
        currentUser.branchId ??
        state.branches.find((b) => b.country === 'BS')?.id ??
        'b-bs-nas';
      const originBranch = state.branches.find((b) => b.id === originBranchId)!;

      const quote = calculateTransferQuote(
        input.amountBSD,
        state.feeTiers,
        currentExchangeRate.rate,
        state.company.agentCommissionSharePct
      );

      const todayStr = new Date().toDateString();
      const senderDailyTotalBSD = state.transfers
        .filter((t) => t.senderId === sender.id && new Date(t.createdAt).toDateString() === todayStr && t.status !== TransferStatus.ANNULE)
        .reduce((sum, t) => sum + t.amountSentBSD, 0);

      const risk = evaluateComplianceRisk({
        amountBSD: quote.amountSentBSD,
        senderDailyTotalBSD,
        senderVerified: sender.verificationStatus === 'VERIFIE',
        amlThresholdBSD: state.company.amlAlertThresholdBSD,
        dailyLimitBSD: state.company.defaultTransferLimitBSD,
      });

      const seq = 109 + state.transfers.length;
      const nowIso = new Date().toISOString();
      const initialStatus: TransferStatus = risk.requiresReview
        ? TransferStatus.EN_VERIFICATION
        : input.confirmFundingImmediately
          ? TransferStatus.DISPONIBLE_AU_RETRAIT
          : TransferStatus.EN_ATTENTE_DE_FINANCEMENT;

      const fundingConfirmed = Boolean(input.confirmFundingImmediately && !risk.requiresReview);
      const transferId = makeId('tr');
      const reference = generateTransferReference(seq, 2026);
      const pickupCode = generatePickupCode();

      const transfer: Transfer = {
        id: transferId,
        reference,
        pickupCode,
        senderId: sender.id,
        senderName: `${sender.firstName} ${sender.lastName}`,
        senderPhone: sender.phone,
        originCountry: originBranch.country,
        originCity: originBranch.city,
        originBranchId: originBranch.id,
        beneficiaryId: makeId('ben'),
        beneficiaryName: input.beneficiaryName.trim(),
        beneficiaryPhone: input.beneficiaryPhone.trim(),
        destinationCountry: 'HT',
        destinationDepartment: input.destinationDepartment,
        destinationCommune: input.destinationCommune,
        destinationBranchId: input.destinationBranchId,
        amountSentBSD: quote.amountSentBSD,
        feeBSD: quote.feeBSD,
        totalChargedBSD: quote.totalChargedBSD,
        exchangeRateApplied: currentExchangeRate.rate,
        exchangeRateId: currentExchangeRate.id,
        amountToReceiveHTG: quote.amountToReceiveHTG,
        agentCommissionBSD: quote.agentCommissionBSD,
        createdByAgentId: currentAgent?.id ?? currentUser.id,
        createdByName: currentUser.fullName,
        fundingConfirmed,
        fundingChannel: fundingConfirmed ? input.fundingChannel || 'Espèces guichet (TEST)' : undefined,
        fundingReference: fundingConfirmed ? input.fundingReference || `DEP-${seq}` : undefined,
        fundingConfirmedBy: fundingConfirmed ? currentUser.fullName : undefined,
        fundingConfirmedAt: fundingConfirmed ? nowIso : undefined,
        status: initialStatus,
        complianceFlag: risk.requiresReview ? risk.flags.join(' · ') : undefined,
        isTestData: true,
        history: [
          {
            id: makeId('hist'),
            transferId,
            fromStatus: null,
            toStatus: initialStatus,
            actorId: currentUser.id,
            actorName: currentUser.fullName,
            note: risk.requiresReview
              ? `Créé avec alerte conformité : ${risk.flags.join(' · ')}`
              : fundingConfirmed
                ? 'Créé et financé — disponible au retrait'
                : 'Créé en attente de confirmation de réception des fonds',
            timestamp: nowIso,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setState((prev) => {
        const updatedBranches = fundingConfirmed
          ? prev.branches.map((b) =>
              b.id === originBranch.id
                ? { ...b, cashBalanceBSD: roundCurrency(b.cashBalanceBSD + quote.totalChargedBSD) }
                : b
            )
          : prev.branches;

        const updatedRegisters = fundingConfirmed
          ? prev.cashRegisters.map((r) =>
              r.branchId === originBranch.id && r.currency === 'BSD'
                ? {
                    ...r,
                    currentBalance: roundCurrency(r.currentBalance + quote.totalChargedBSD),
                    expectedBalance: roundCurrency(r.expectedBalance + quote.totalChargedBSD),
                  }
                : r
            )
          : prev.cashRegisters;

        const targetRegister = prev.cashRegisters.find(
          (r) => r.branchId === originBranch.id && r.currency === 'BSD'
        );

        const nextMovements =
          fundingConfirmed && targetRegister
            ? [
                {
                  id: makeId('cm'),
                  registerId: targetRegister.id,
                  branchId: originBranch.id,
                  type: 'ENTREE' as const,
                  currency: 'BSD' as const,
                  amount: quote.totalChargedBSD,
                  reference,
                  description: `Encaissement transfert ${reference} (capital + frais)`,
                  actorId: currentUser.id,
                  actorName: currentUser.fullName,
                  createdAt: nowIso,
                },
                ...prev.cashMovements,
              ]
            : prev.cashMovements;

        const nextCompliance = risk.requiresReview
          ? [
              {
                id: makeId('cc'),
                transferId,
                transferReference: reference,
                customerId: sender.id,
                customerName: `${sender.firstName} ${sender.lastName}`,
                checkType: 'PLAFOND' as const,
                severity: 'ELEVEE' as const,
                status: 'OUVERTE' as const,
                summary: risk.flags.join(' · '),
                createdAt: nowIso,
                updatedAt: nowIso,
              },
              ...prev.complianceChecks,
            ]
          : prev.complianceChecks;

        return {
          ...prev,
          transfers: [transfer, ...prev.transfers],
          customers: prev.customers.map((c) =>
            c.id === sender.id
              ? {
                  ...c,
                  totalSentBSD: roundCurrency(c.totalSentBSD + quote.amountSentBSD),
                  transferCount: c.transferCount + 1,
                }
              : c
          ),
          branches: updatedBranches,
          cashRegisters: updatedRegisters,
          cashMovements: nextMovements,
          complianceChecks: nextCompliance,
          commissions: fundingConfirmed
            ? [
                {
                  id: makeId('com'),
                  transferId,
                  transferReference: reference,
                  agentId: currentAgent?.id ?? currentUser.id,
                  agentName: currentUser.fullName,
                  branchId: originBranch.id,
                  role: 'ENVOI',
                  amountBSD: quote.agentCommissionBSD,
                  createdAt: nowIso,
                },
                ...prev.commissions,
              ]
            : prev.commissions,
          notifications: appendNotification(prev, {
            type: risk.requiresReview ? 'VERIFICATION' : fundingConfirmed ? 'TRANSFERT_DISPONIBLE' : 'NOUVEAU_TRANSFERT',
            title: risk.requiresReview
              ? `Vérification AML : ${reference}`
              : fundingConfirmed
                ? `Prêt au retrait : ${reference}`
                : `Nouveau transfert en attente : ${reference}`,
            message: `${transfer.senderName} → ${transfer.beneficiaryName} (${quote.amountSentBSD.toFixed(2)} BSD / ${quote.amountToReceiveHTG.toLocaleString('fr-FR')} HTG).`,
            relatedId: transferId,
            targetRoles: risk.requiresReview
              ? [UserRole.SUPER_ADMIN, UserRole.ADMIN]
              : [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT],
            targetBranchId: input.destinationBranchId ?? undefined,
          }),
          auditLogs: appendAudit(
            prev,
            currentUser,
            'TRANSFERT_CREE',
            'transfers',
            reference,
            'SUCCES',
            `Création ${transfer.amountSentBSD} BSD -> ${transfer.amountToReceiveHTG} HTG (${initialStatus})`,
            undefined,
            { status: initialStatus, fundingConfirmed, exchangeRateApplied: currentExchangeRate.rate }
          ),
        };
      });

      pushToast(
        risk.requiresReview ? 'info' : 'success',
        risk.requiresReview
          ? `Transfert ${reference} créé et placé en vérification AML.`
          : `Transfert ${reference} enregistré (${initialStatus}).`
      );
      return { ok: true, message: `Transfert ${reference} créé.`, data: transfer };
    },
    [currentUser, currentAgent, currentExchangeRate, state, pushToast]
  );

  const confirmFunding = useCallback(
    (transferId: string, channel: string, reference: string): ActionResult<Transfer> => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const target = state.transfers.find((t) => t.id === transferId);
      if (!target) return { ok: false, message: 'Transfert introuvable.' };
      if (target.fundingConfirmed) {
        return { ok: false, message: 'Les fonds de ce transfert ont déjà été confirmés.' };
      }
      if (target.status !== TransferStatus.EN_ATTENTE_DE_FINANCEMENT) {
        return { ok: false, message: `Impossible de financer un transfert au statut ${target.status}.` };
      }
      if (!reference.trim()) {
        return { ok: false, message: 'La référence de confirmation des fonds est obligatoire.' };
      }

      const nowIso = new Date().toISOString();
      const updated: Transfer = {
        ...target,
        fundingConfirmed: true,
        fundingChannel: channel,
        fundingReference: reference.trim(),
        fundingConfirmedBy: currentUser.fullName,
        fundingConfirmedAt: nowIso,
        status: TransferStatus.DISPONIBLE_AU_RETRAIT,
        updatedAt: nowIso,
        history: [
          ...target.history,
          {
            id: makeId('hist'),
            transferId,
            fromStatus: target.status,
            toStatus: TransferStatus.DISPONIBLE_AU_RETRAIT,
            actorId: currentUser.id,
            actorName: currentUser.fullName,
            note: `Réception des fonds confirmée (${channel} · ${reference.trim()})`,
            timestamp: nowIso,
          },
        ],
      };

      setState((prev) => {
        const reg = prev.cashRegisters.find((r) => r.branchId === target.originBranchId && r.currency === 'BSD');
        return {
          ...prev,
          transfers: prev.transfers.map((t) => (t.id === transferId ? updated : t)),
          branches: prev.branches.map((b) =>
            b.id === target.originBranchId
              ? { ...b, cashBalanceBSD: roundCurrency(b.cashBalanceBSD + target.totalChargedBSD) }
              : b
          ),
          cashRegisters: prev.cashRegisters.map((r) =>
            r.branchId === target.originBranchId && r.currency === 'BSD'
              ? {
                  ...r,
                  currentBalance: roundCurrency(r.currentBalance + target.totalChargedBSD),
                  expectedBalance: roundCurrency(r.expectedBalance + target.totalChargedBSD),
                }
              : r
          ),
          cashMovements: reg
            ? [
                {
                  id: makeId('cm'),
                  registerId: reg.id,
                  branchId: target.originBranchId,
                  type: 'ENTREE',
                  currency: 'BSD',
                  amount: target.totalChargedBSD,
                  reference: target.reference,
                  description: `Confirmation financement (${channel})`,
                  actorId: currentUser.id,
                  actorName: currentUser.fullName,
                  createdAt: nowIso,
                },
                ...prev.cashMovements,
              ]
            : prev.cashMovements,
          commissions: [
            {
              id: makeId('com'),
              transferId: target.id,
              transferReference: target.reference,
              agentId: target.createdByAgentId,
              agentName: target.createdByName,
              branchId: target.originBranchId,
              role: 'ENVOI',
              amountBSD: target.agentCommissionBSD,
              createdAt: nowIso,
            },
            ...prev.commissions,
          ],
          notifications: appendNotification(prev, {
            type: 'TRANSFERT_DISPONIBLE',
            title: `Fonds confirmés : ${target.reference}`,
            message: `${target.beneficiaryName} peut désormais retirer ${target.amountToReceiveHTG.toLocaleString('fr-FR')} HTG.`,
            relatedId: target.id,
            targetRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT],
            targetBranchId: target.destinationBranchId ?? undefined,
          }),
          auditLogs: appendAudit(
            prev,
            currentUser,
            'FINANCEMENT_CONFIRME',
            'transfers',
            target.reference,
            'SUCCES',
            `Fonds reçus via ${channel} (Réf. ${reference.trim()})`,
            { status: target.status, fundingConfirmed: false },
            { status: TransferStatus.DISPONIBLE_AU_RETRAIT, fundingConfirmed: true }
          ),
        };
      });

      pushToast('success', `Financement confirmé : ${target.reference} disponible au retrait.`);
      return { ok: true, message: 'Financement confirmé.', data: updated };
    },
    [currentUser, state.transfers, pushToast]
  );

  const processPayout = useCallback(
    (params: {
      transferId: string;
      idType: string;
      idNumberRaw: string;
      verifiedIdentity: boolean;
    }): ActionResult<Transfer> => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const target = state.transfers.find((t) => t.id === params.transferId);
      if (!target) return { ok: false, message: 'Transfert introuvable.' };

      const eligibility = checkPayoutEligibility(target);
      if (!eligibility.eligible) {
        setState((prev) => ({
          ...prev,
          auditLogs: appendAudit(
            prev,
            currentUser,
            'TENTATIVE_PAIEMENT_REFUSEE',
            'transfers',
            target.reference,
            'REFUSE',
            eligibility.reason || 'Conditions de retrait non remplies'
          ),
        }));
        pushToast('error', eligibility.reason || 'Retrait refusé.');
        return { ok: false, message: eligibility.reason || 'Retrait refusé.' };
      }

      if (!params.verifiedIdentity) {
        return { ok: false, message: 'Vous devez confirmer la vérification d\'identité du bénéficiaire.' };
      }
      if (params.idNumberRaw.trim().length < 5) {
        return { ok: false, message: 'Veuillez saisir un numéro de pièce d\'identité valide.' };
      }

      const branchId =
        currentUser.branchId ??
        target.destinationBranchId ??
        state.branches.find((b) => b.country === 'HT')?.id ??
        'b-ht-pap';
      const maskedId = maskDocumentNumber(params.idNumberRaw);
      const nowIso = new Date().toISOString();

      const updated: Transfer = {
        ...target,
        status: TransferStatus.PAYE,
        payoutAgentId: currentAgent?.id ?? currentUser.id,
        payoutAgentName: currentUser.fullName,
        payoutBranchId: branchId,
        payoutIdType: params.idType,
        payoutIdNumberMasked: maskedId,
        paidAt: nowIso,
        updatedAt: nowIso,
        history: [
          ...target.history,
          {
            id: makeId('hist'),
            transferId: target.id,
            fromStatus: target.status,
            toStatus: TransferStatus.PAYE,
            actorId: currentUser.id,
            actorName: currentUser.fullName,
            note: `Retrait payé au bénéficiaire (${params.idType} ${maskedId})`,
            timestamp: nowIso,
          },
        ],
      };

      setState((prev) => {
        const reg = prev.cashRegisters.find((r) => r.branchId === branchId && r.currency === 'HTG');
        return {
          ...prev,
          transfers: prev.transfers.map((t) => (t.id === target.id ? updated : t)),
          branches: prev.branches.map((b) =>
            b.id === branchId
              ? { ...b, cashBalanceHTG: Math.max(0, b.cashBalanceHTG - target.amountToReceiveHTG) }
              : b
          ),
          cashRegisters: prev.cashRegisters.map((r) =>
            r.branchId === branchId && r.currency === 'HTG'
              ? {
                  ...r,
                  currentBalance: Math.max(0, r.currentBalance - target.amountToReceiveHTG),
                  expectedBalance: Math.max(0, r.expectedBalance - target.amountToReceiveHTG),
                }
              : r
          ),
          cashMovements: reg
            ? [
                {
                  id: makeId('cm'),
                  registerId: reg.id,
                  branchId,
                  type: 'SORTIE',
                  currency: 'HTG',
                  amount: target.amountToReceiveHTG,
                  reference: target.reference,
                  description: `Paiement retrait à ${target.beneficiaryName}`,
                  actorId: currentUser.id,
                  actorName: currentUser.fullName,
                  createdAt: nowIso,
                },
                ...prev.cashMovements,
              ]
            : prev.cashMovements,
          payouts: [
            {
              id: makeId('pay'),
              transferId: target.id,
              transferReference: target.reference,
              branchId,
              agentId: currentAgent?.id ?? currentUser.id,
              agentName: currentUser.fullName,
              beneficiaryName: target.beneficiaryName,
              idType: params.idType,
              idNumberMasked: maskedId,
              amountPaidHTG: target.amountToReceiveHTG,
              currency: 'HTG',
              paidAt: nowIso,
            },
            ...prev.payouts,
          ],
          commissions: [
            {
              id: makeId('com'),
              transferId: target.id,
              transferReference: target.reference,
              agentId: currentAgent?.id ?? currentUser.id,
              agentName: currentUser.fullName,
              branchId,
              role: 'PAIEMENT',
              amountBSD: roundCurrency(target.agentCommissionBSD * 0.5),
              createdAt: nowIso,
            },
            ...prev.commissions,
          ],
          notifications: appendNotification(prev, {
            type: 'TRANSFERT_PAYE',
            title: `Retrait payé : ${target.reference}`,
            message: `${target.beneficiaryName} a reçu ${target.amountToReceiveHTG.toLocaleString('fr-FR')} HTG.`,
            relatedId: target.id,
            targetRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
          }),
          auditLogs: appendAudit(
            prev,
            currentUser,
            'RETRAIT_PAYE',
            'transfers',
            target.reference,
            'SUCCES',
            `Paiement définitif (${params.idType} ${maskedId})`,
            { status: target.status },
            { status: TransferStatus.PAYE, amountHTG: target.amountToReceiveHTG }
          ),
        };
      });

      pushToast('success', `Retrait validé : ${target.reference} payé.`);
      return { ok: true, message: 'Retrait confirmé.', data: updated };
    },
    [currentUser, currentAgent, state.transfers, state.branches, pushToast]
  );

  const updateTransferStatus = useCallback(
    (transferId: string, targetStatus: TransferStatus, reason: string): ActionResult<Transfer> => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      if (!hasPermission(currentUser.role, 'canCancelOrSuspend')) {
        setState((prev) => ({
          ...prev,
          auditLogs: appendAudit(
            prev,
            currentUser,
            'MODIFICATION_STATUT_REFUSEE',
            'transfers',
            transferId,
            'REFUSE',
            'Action réservée à la direction'
          ),
        }));
        pushToast('error', 'Action non autorisée pour votre rôle.');
        return { ok: false, message: 'Action non autorisée.' };
      }

      const target = state.transfers.find((t) => t.id === transferId);
      if (!target) return { ok: false, message: 'Transfert introuvable.' };
      if (target.status === TransferStatus.PAYE) {
        return { ok: false, message: 'Un transfert payé est immuable et ne peut être modifié.' };
      }
      if (!reason.trim()) {
        return { ok: false, message: 'Un motif traçable est obligatoire.' };
      }

      const nowIso = new Date().toISOString();
      const updated: Transfer = {
        ...target,
        status: targetStatus,
        cancellationReason: targetStatus === TransferStatus.ANNULE ? reason.trim() : target.cancellationReason,
        updatedAt: nowIso,
        history: [
          ...target.history,
          {
            id: makeId('hist'),
            transferId: target.id,
            fromStatus: target.status,
            toStatus: targetStatus,
            actorId: currentUser.id,
            actorName: currentUser.fullName,
            note: reason.trim(),
            timestamp: nowIso,
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        transfers: prev.transfers.map((t) => (t.id === transferId ? updated : t)),
        notifications: appendNotification(prev, {
          type: targetStatus === TransferStatus.ANNULE ? 'TRANSFERT_ANNULE' : 'TRANSFERT_SUSPENDU',
          title: `${target.reference} → ${targetStatus}`,
          message: reason.trim(),
          relatedId: target.id,
          targetRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT],
        }),
        auditLogs: appendAudit(
          prev,
          currentUser,
          `TRANSFERT_${targetStatus}`,
          'transfers',
          target.reference,
          'SUCCES',
          reason.trim(),
          { status: target.status },
          { status: targetStatus }
        ),
      }));

      pushToast('info', `Statut mis à jour : ${target.reference} (${targetStatus}).`);
      return { ok: true, message: 'Statut mis à jour.', data: updated };
    },
    [currentUser, state.transfers, pushToast]
  );

  const addCustomer = useCallback(
    (
      payload: Omit<Customer, 'id' | 'customerCode' | 'totalSentBSD' | 'transferCount' | 'createdAt'>
    ): ActionResult<Customer> => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const customer: Customer = {
        ...payload,
        id: makeId('cust'),
        customerCode: `CLT-${String(105 + state.customers.length).padStart(5, '0')}`,
        totalSentBSD: 0,
        transferCount: 0,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        customers: [customer, ...prev.customers],
        auditLogs: appendAudit(
          prev,
          currentUser,
          'CLIENT_CREE',
          'customers',
          customer.customerCode,
          'SUCCES',
          `Enregistrement client ${customer.firstName} ${customer.lastName}`
        ),
      }));
      pushToast('success', `Client ${customer.firstName} ${customer.lastName} enregistré.`);
      return { ok: true, message: 'Client créé.', data: customer };
    },
    [currentUser, state.customers.length, pushToast]
  );

  const verifyCustomer = useCallback(
    (customerId: string): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? {
                ...c,
                verificationStatus: 'VERIFIE',
                identityDocuments: c.identityDocuments.map((d) => ({
                  ...d,
                  verified: true,
                  verifiedBy: currentUser.fullName,
                  verifiedAt: nowIso,
                })),
              }
            : c
        ),
        auditLogs: appendAudit(
          prev,
          currentUser,
          'KYC_VALIDE',
          'customers',
          customerId,
          'SUCCES',
          'Identité et pièce justificative vérifiées'
        ),
      }));
      pushToast('success', 'Statut KYC vérifié.');
      return { ok: true, message: 'Vérifié.' };
    },
    [currentUser, pushToast]
  );

  const addBranch = useCallback(
    (branch: Omit<Branch, 'id' | 'createdAt'>): ActionResult<Branch> => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageBranches')) {
        return { ok: false, message: 'Droit insuffisant.' };
      }
      const created: Branch = {
        ...branch,
        id: makeId('b'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        branches: [...prev.branches, created],
        notifications: appendNotification(prev, {
          type: 'NOUVELLE_AGENCE',
          title: `Nouvelle agence : ${created.name}`,
          message: `Ouverture dans ${created.department} (${created.country}).`,
          targetRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
        }),
        auditLogs: appendAudit(prev, currentUser, 'AGENCE_CREEE', 'branches', created.code, 'SUCCES', created.name),
      }));
      pushToast('success', `Agence ${created.name} ajoutée.`);
      return { ok: true, message: 'Agence créée.', data: created };
    },
    [currentUser, pushToast]
  );

  const updateBranchStatus = useCallback(
    (branchId: string, status: Branch['status']): ActionResult => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageBranches')) {
        return { ok: false, message: 'Droit insuffisant.' };
      }
      setState((prev) => ({
        ...prev,
        branches: prev.branches.map((b) => (b.id === branchId ? { ...b, status } : b)),
        auditLogs: appendAudit(prev, currentUser, 'AGENCE_STATUT', 'branches', branchId, 'SUCCES', `Statut → ${status}`),
      }));
      pushToast('info', `Statut agence mis à jour (${status}).`);
      return { ok: true, message: 'Mis à jour.' };
    },
    [currentUser, pushToast]
  );

  const addAgent = useCallback(
    (params: {
      fullName: string;
      email: string;
      phone: string;
      address: string;
      branchId: string;
      roleLabel: string;
      permissions: Agent['permissions'];
    }): ActionResult<Agent> => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageAgents')) {
        return { ok: false, message: 'Droit insuffisant.' };
      }
      const branch = state.branches.find((b) => b.id === params.branchId);
      if (!branch) return { ok: false, message: 'Agence invalide.' };
      const profileId = makeId('u-ag');
      const agentId = makeId('ag');
      const nowIso = new Date().toISOString();

      const profile: Profile = {
        id: profileId,
        email: params.email.trim().toLowerCase(),
        fullName: params.fullName.trim(),
        role: UserRole.AGENT,
        phone: params.phone.trim(),
        address: params.address.trim(),
        country: branch.country,
        city: branch.city,
        branchId: branch.id,
        status: 'ACTIF',
        protectedAccount: false,
        createdAt: nowIso,
      };
      const agent: Agent = {
        id: agentId,
        profileId,
        agentCode: `AGT-${branch.country}-${String(state.agents.length + 1).padStart(3, '0')}`,
        fullName: params.fullName.trim(),
        phone: params.phone.trim(),
        address: params.address.trim(),
        country: branch.country,
        city: branch.city,
        branchId: branch.id,
        loginIdentifier: profile.email,
        roleLabel: params.roleLabel,
        permissions: params.permissions,
        status: 'ACTIF',
        commissionBalanceBSD: 0,
        createdAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        profiles: [...prev.profiles, profile],
        agents: [...prev.agents, agent],
        notifications: appendNotification(prev, {
          type: 'NOUVEL_AGENT',
          title: `Nouvel agent : ${agent.fullName}`,
          message: `Affecté à ${branch.name}.`,
          targetRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
        }),
        auditLogs: appendAudit(prev, currentUser, 'AGENT_CREE', 'agents', agent.agentCode, 'SUCCES', `${agent.fullName} → ${branch.name}`),
      }));
      pushToast('success', `Agent ${agent.fullName} créé.`);
      return { ok: true, message: 'Agent créé.', data: agent };
    },
    [currentUser, state.branches, state.agents.length, pushToast]
  );

  const toggleAgentStatus = useCallback(
    (agentId: string): ActionResult => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageAgents')) {
        return { ok: false, message: 'Droit insuffisant.' };
      }
      const target = state.agents.find((a) => a.id === agentId);
      if (!target) return { ok: false, message: 'Agent introuvable.' };
      const nextStatus = target.status === 'ACTIF' ? 'SUSPENDU' : 'ACTIF';
      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((a) => (a.id === agentId ? { ...a, status: nextStatus } : a)),
        profiles: prev.profiles.map((p) => (p.id === target.profileId ? { ...p, status: nextStatus } : p)),
        auditLogs: appendAudit(
          prev,
          currentUser,
          nextStatus === 'SUSPENDU' ? 'AGENT_SUSPENDU' : 'AGENT_REACTIVE',
          'agents',
          target.agentCode,
          'SUCCES',
          `Statut → ${nextStatus}`
        ),
      }));
      pushToast('info', `Agent ${target.fullName} : ${nextStatus}.`);
      return { ok: true, message: 'Mis à jour.' };
    },
    [currentUser, state.agents, pushToast]
  );

  const addExchangeRate = useCallback(
    (rate: number, note: string): ActionResult => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageExchangeRates')) {
        return { ok: false, message: 'Droit insuffisant pour modifier le taux.' };
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        return { ok: false, message: 'Taux invalide.' };
      }
      const prevRate = currentExchangeRate.rate;
      const newRateObj = {
        id: makeId('er'),
        fromCurrency: 'BSD' as const,
        toCurrency: 'HTG' as const,
        rate,
        effectiveFrom: new Date().toISOString(),
        setByName: currentUser.fullName,
        setById: currentUser.id,
        note: note.trim() || 'Mise à jour du taux officiel',
        isCurrent: true,
      };
      setState((prev) => ({
        ...prev,
        exchangeRates: [
          ...prev.exchangeRates.map((r) => ({ ...r, isCurrent: false })),
          newRateObj,
        ],
        notifications: appendNotification(prev, {
          type: 'TAUX_MODIFIE',
          title: `Nouveau taux : 1 BSD = ${rate.toFixed(2)} HTG`,
          message: `Remplace ${prevRate.toFixed(2)} HTG. Les transferts existants conservent leur taux d'origine.`,
          targetRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT],
        }),
        auditLogs: appendAudit(
          prev,
          currentUser,
          'TAUX_CHANGE_MIS_A_JOUR',
          'exchange_rates',
          newRateObj.id,
          'SUCCES',
          newRateObj.note,
          { rate: prevRate },
          { rate }
        ),
      }));
      pushToast('success', `Nouveau taux appliqué : 1 BSD = ${rate.toFixed(2)} HTG.`);
      return { ok: true, message: 'Taux mis à jour.' };
    },
    [currentUser, currentExchangeRate.rate, pushToast]
  );

  const updateFeeTier = useCallback(
    (tierId: string, flatFeeBSD: number, percentFee: number, isActive: boolean): ActionResult => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageFees')) {
        return { ok: false, message: 'Droit insuffisant.' };
      }
      setState((prev) => ({
        ...prev,
        feeTiers: prev.feeTiers.map((t: FeeTier) =>
          t.id === tierId
            ? { ...t, flatFeeBSD, percentFee, isActive, updatedAt: new Date().toISOString() }
            : t
        ),
        auditLogs: appendAudit(
          prev,
          currentUser,
          'FRAIS_MODIFIE',
          'transaction_fees',
          tierId,
          'SUCCES',
          `Fixe ${flatFeeBSD} BSD + ${percentFee}%`
        ),
      }));
      pushToast('success', 'Barème de frais mis à jour.');
      return { ok: true, message: 'Barème mis à jour.' };
    },
    [currentUser, pushToast]
  );

  const recordCashMovement = useCallback(
    (params: {
      registerId: string;
      type: CashMovement['type'];
      amount: number;
      description: string;
      reference: string;
    }): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const reg = state.cashRegisters.find((r) => r.id === params.registerId);
      if (!reg) return { ok: false, message: 'Caisse introuvable.' };
      if (params.amount <= 0) return { ok: false, message: 'Montant invalide.' };

      const delta = params.type === 'SORTIE' ? -params.amount : params.amount;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        cashRegisters: prev.cashRegisters.map((r) =>
          r.id === reg.id
            ? {
                ...r,
                currentBalance: Math.max(0, roundCurrency(r.currentBalance + delta)),
                discrepancy: roundCurrency(Math.max(0, r.currentBalance + delta) - r.expectedBalance),
                lastReconciledAt: nowIso,
              }
            : r
        ),
        cashMovements: [
          {
            id: makeId('cm'),
            registerId: reg.id,
            branchId: reg.branchId,
            type: params.type,
            currency: reg.currency,
            amount: params.amount,
            reference: params.reference.trim() || `CAISSE-${Date.now().toString().slice(-4)}`,
            description: params.description.trim(),
            actorId: currentUser.id,
            actorName: currentUser.fullName,
            createdAt: nowIso,
          },
          ...prev.cashMovements,
        ],
        auditLogs: appendAudit(
          prev,
          currentUser,
          'MOUVEMENT_CAISSE',
          'cash_registers',
          reg.id,
          'SUCCES',
          `${params.type} ${params.amount} ${reg.currency} — ${params.description}`
        ),
      }));
      pushToast('success', 'Opération de caisse enregistrée.');
      return { ok: true, message: 'Enregistré.' };
    },
    [currentUser, state.cashRegisters, pushToast]
  );

  const updateComplianceStatus = useCallback(
    (checkId: string, status: ComplianceStatus, note: string): ActionResult => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageCompliance')) {
        return { ok: false, message: 'Action réservée à la direction.' };
      }
      const targetCheck = state.complianceChecks.find((c) => c.id === checkId);
      setState((prev) => ({
        ...prev,
        complianceChecks: prev.complianceChecks.map((c) =>
          c.id === checkId
            ? { ...c, status, resolutionNote: note, reviewedBy: currentUser.fullName, updatedAt: new Date().toISOString() }
            : c
        ),
        transfers:
          targetCheck?.transferId && status === 'RESOLUE'
            ? prev.transfers.map((t) =>
                t.id === targetCheck.transferId && t.status === TransferStatus.EN_VERIFICATION
                  ? {
                      ...t,
                      status: t.fundingConfirmed
                        ? TransferStatus.DISPONIBLE_AU_RETRAIT
                        : TransferStatus.EN_ATTENTE_DE_FINANCEMENT,
                      updatedAt: new Date().toISOString(),
                    }
                  : t
              )
            : prev.transfers,
        auditLogs: appendAudit(
          prev,
          currentUser,
          'CONFORMITE_DECISION',
          'compliance_checks',
          checkId,
          'SUCCES',
          `${status} — ${note}`
        ),
      }));
      pushToast('success', 'Décision de conformité enregistrée.');
      return { ok: true, message: 'Enregistré.' };
    },
    [currentUser, state.complianceChecks, pushToast]
  );

  const addComplaint = useCallback(
    (params: Omit<Complaint, 'id' | 'ticketCode' | 'status' | 'createdAt'>): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      const item: Complaint = {
        ...params,
        id: makeId('cmp'),
        ticketCode: `REC-2026-${String(15 + state.complaints.length).padStart(3, '0')}`,
        status: 'OUVERTE',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        complaints: [item, ...prev.complaints],
        auditLogs: appendAudit(prev, currentUser, 'RECLAMATION_OUVERTE', 'complaints', item.ticketCode, 'SUCCES', item.subject),
      }));
      pushToast('success', `Réclamation ${item.ticketCode} créée.`);
      return { ok: true, message: 'Créée.' };
    },
    [currentUser, state.complaints.length, pushToast]
  );

  const updateComplaintStatus = useCallback(
    (id: string, status: Complaint['status'], resolution?: string): ActionResult => {
      if (!currentUser) return { ok: false, message: 'Session requise.' };
      setState((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) => (c.id === id ? { ...c, status, resolution, assignedTo: currentUser.fullName } : c)),
        auditLogs: appendAudit(prev, currentUser, 'RECLAMATION_MISE_A_JOUR', 'complaints', id, 'SUCCES', `Statut → ${status}`),
      }));
      pushToast('info', 'Réclamation mise à jour.');
      return { ok: true, message: 'Mise à jour.' };
    },
    [currentUser, pushToast]
  );

  const updateCompanySettings = useCallback(
    (patch: Partial<CompanySettings>): ActionResult => {
      if (!currentUser || !hasPermission(currentUser.role, 'canManageTechnicalSettings')) {
        pushToast('error', 'Paramètres techniques réservés au Super Administrateur.');
        return { ok: false, message: 'Action réservée au Super Administrateur.' };
      }
      setState((prev) => ({
        ...prev,
        company: {
          ...prev.company,
          ...patch,
          leadDeveloper: prev.company.leadDeveloper,
          updatedAt: new Date().toISOString(),
        },
        auditLogs: appendAudit(
          prev,
          currentUser,
          'PARAMETRES_PLATEFORME',
          'company_settings',
          'comp-1',
          'SUCCES',
          'Mise à jour des paramètres globaux'
        ),
      }));
      pushToast('success', 'Paramètres de la plateforme sauvegardés.');
      return { ok: true, message: 'Sauvegardé.' };
    },
    [currentUser, pushToast]
  );

  const markNotificationRead = useCallback(
    (notifId: string) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notifId && !n.readBy.includes(currentUser.id)
            ? { ...n, readBy: [...n.readBy, currentUser.id] }
            : n
        ),
      }));
    },
    [currentUser]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.readBy.includes(currentUser.id) ? n : { ...n, readBy: [...n.readBy, currentUser.id] }
      ),
    }));
  }, [currentUser]);

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        currentAgent,
        activePage,
        setActivePage,
        globalSearch,
        setGlobalSearch,
        loginAttemptsLeft,
        isLockedOut,
        environment: ACTIVE_ENVIRONMENT,
        supabaseReady: isSupabaseConfigured,
        toasts,
        dismissToast,
        currentExchangeRate,
        receiptModal,
        openReceipt: (transfer, mode) => setReceiptModal({ transfer, mode }),
        closeReceipt: () => setReceiptModal(null),
        loginByEmail,
        quickDemoLogin,
        logout,
        createTransfer,
        confirmFunding,
        processPayout,
        updateTransferStatus,
        addCustomer,
        verifyCustomer,
        addBranch,
        updateBranchStatus,
        addAgent,
        toggleAgentStatus,
        addExchangeRate,
        updateFeeTier,
        recordCashMovement,
        updateComplianceStatus,
        addComplaint,
        updateComplaintStatus,
        updateCompanySettings,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans AppProvider');
  return ctx;
}
