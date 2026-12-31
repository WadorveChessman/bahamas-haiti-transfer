export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  AGENT = 'AGENT',
}

export enum TransferStatus {
  BROUILLON = 'BROUILLON',
  EN_ATTENTE_DE_FINANCEMENT = 'EN_ATTENTE_DE_FINANCEMENT',
  FINANCE = 'FINANCÉ',
  EN_COURS_DE_TRAITEMENT = 'EN_COURS_DE_TRAITEMENT',
  DISPONIBLE_AU_RETRAIT = 'DISPONIBLE_AU_RETRAIT',
  PAYE = 'PAYÉ',
  ANNULE = 'ANNULÉ',
  SUSPENDU = 'SUSPENDU',
  EN_VERIFICATION = 'EN_VÉRIFICATION',
  REMBOURSEMENT_EN_COURS = 'REMBOURSEMENT_EN_COURS',
  REMBOURSE = 'REMBOURSÉ',
}

export type Currency = 'BSD' | 'HTG';
export type CountryCode = 'BS' | 'HT';
export type AppMode = 'TEST' | 'PRODUCTION';
export type VerificationStatus = 'VERIFIE' | 'EN_ATTENTE' | 'REJETE' | 'A_COMPLETER';
export type ComplianceSeverity = 'FAIBLE' | 'MOYENNE' | 'ELEVEE' | 'CRITIQUE';
export type ComplianceStatus = 'OUVERTE' | 'EN_COURS' | 'RESOLUE' | 'BLOQUEE';

export interface CompanySettings {
  id: string;
  commercialName: string;
  legalName: string;
  tagline: string;
  supportPhoneBS: string;
  supportPhoneHT: string;
  supportEmail: string;
  headquarters: string;
  defaultTransferLimitBSD: number;
  dailyAgentLimitBSD: number;
  amlAlertThresholdBSD: number;
  agentCommissionSharePct: number;
  environment: AppMode;
  appVersion: string;
  leadDeveloper: string;
  allowPublicRegistration: boolean;
  maxLoginAttempts: number;
  updatedAt: string;
}

export interface RolePermissionSet {
  canManageAdmins: boolean;
  canManageTechnicalSettings: boolean;
  canManageExchangeRates: boolean;
  canManageFees: boolean;
  canManageBranches: boolean;
  canManageAgents: boolean;
  canViewAllBranches: boolean;
  canCreateTransfers: boolean;
  canConfirmFunding: boolean;
  canProcessPayout: boolean;
  canCancelOrSuspend: boolean;
  canApproveRefunds: boolean;
  canManageCompliance: boolean;
  canExportReports: boolean;
  canViewAuditLogs: boolean;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone: string;
  address: string;
  country: CountryCode;
  city: string;
  branchId: string | null;
  avatarUrl?: string;
  status: 'ACTIF' | 'SUSPENDU';
  protectedAccount: boolean;
  createdAt: string;
  passwordHashDemo?: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  country: CountryCode;
  department: string;
  city: string;
  commune: string;
  address: string;
  phone: string;
  managerName: string;
  status: 'OPERATIONNELLE' | 'MAINTENANCE' | 'FERMEE';
  cashBalanceBSD: number;
  cashBalanceHTG: number;
  mapX: number; // Percentage 0-100 on corridor map
  mapY: number; // Percentage 0-100 on corridor map
  createdAt: string;
}

export interface Agent {
  id: string;
  profileId: string;
  agentCode: string;
  fullName: string;
  phone: string;
  address: string;
  country: CountryCode;
  city: string;
  branchId: string;
  loginIdentifier: string;
  roleLabel: string;
  permissions: {
    canSend: boolean;
    canPayout: boolean;
    canConfirmFunding: boolean;
    canDeclareCash: boolean;
  };
  status: 'ACTIF' | 'SUSPENDU';
  avatarUrl?: string;
  commissionBalanceBSD: number;
  createdAt: string;
}

export interface IdentityDocument {
  id: string;
  customerId: string;
  type: 'PASSEPORT' | 'CIN_HT' | 'PERMIS_CONDUIRE' | 'CARTE_RESIDENT';
  numberMasked: string;
  issuingCountry: CountryCode;
  expiresAt: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  fileName?: string;
}

export interface Customer {
  id: string;
  customerCode: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone: string;
  address: string;
  country: CountryCode;
  city: string;
  verificationStatus: VerificationStatus;
  identityDocuments: IdentityDocument[];
  totalSentBSD: number;
  transferCount: number;
  notes?: string;
  createdAt: string;
}

export interface Beneficiary {
  id: string;
  fullName: string;
  phone: string;
  country: CountryCode;
  department: string;
  commune: string;
  preferredBranchId?: string;
}

export interface ExchangeRate {
  id: string;
  fromCurrency: Currency;
  toCurrency: Currency;
  rate: number;
  effectiveFrom: string;
  setByName: string;
  setById: string;
  note: string;
  isCurrent: boolean;
}

export interface FeeTier {
  id: string;
  label: string;
  minAmountBSD: number;
  maxAmountBSD: number;
  flatFeeBSD: number;
  percentFee: number;
  isActive: boolean;
  updatedAt: string;
}

export interface TransferStatusEvent {
  id: string;
  transferId: string;
  fromStatus: TransferStatus | null;
  toStatus: TransferStatus;
  actorId: string;
  actorName: string;
  note: string;
  timestamp: string;
}

export interface Transfer {
  id: string;
  reference: string;
  pickupCode: string;
  senderId: string;
  senderName: string;
  senderPhone: string;
  originCountry: CountryCode;
  originCity: string;
  originBranchId: string;
  beneficiaryId: string;
  beneficiaryName: string;
  beneficiaryPhone: string;
  destinationCountry: CountryCode;
  destinationDepartment: string;
  destinationCommune: string;
  destinationBranchId: string | null;
  amountSentBSD: number;
  feeBSD: number;
  totalChargedBSD: number;
  exchangeRateApplied: number;
  exchangeRateId: string;
  amountToReceiveHTG: number;
  agentCommissionBSD: number;
  createdByAgentId: string;
  createdByName: string;
  fundingConfirmed: boolean;
  fundingChannel?: string;
  fundingReference?: string;
  fundingConfirmedBy?: string;
  fundingConfirmedAt?: string;
  payoutAgentId?: string;
  payoutAgentName?: string;
  payoutBranchId?: string;
  payoutIdType?: string;
  payoutIdNumberMasked?: string;
  paidAt?: string;
  cancellationReason?: string;
  status: TransferStatus;
  complianceFlag?: string;
  isTestData: boolean;
  history: TransferStatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CashRegister {
  id: string;
  branchId: string;
  label: string;
  currency: Currency;
  openingBalance: number;
  currentBalance: number;
  expectedBalance: number;
  discrepancy: number;
  lastReconciledAt: string;
  status: 'OUVERTE' | 'FERMEE';
}

export interface CashMovement {
  id: string;
  registerId: string;
  branchId: string;
  type: 'ENTREE' | 'SORTIE' | 'AJUSTEMENT' | 'COMMISSION';
  currency: Currency;
  amount: number;
  reference: string;
  description: string;
  actorId: string;
  actorName: string;
  createdAt: string;
}

export interface PayoutRecord {
  id: string;
  transferId: string;
  transferReference: string;
  branchId: string;
  agentId: string;
  agentName: string;
  beneficiaryName: string;
  idType: string;
  idNumberMasked: string;
  amountPaidHTG: number;
  currency: 'HTG';
  paidAt: string;
}

export interface RefundRecord {
  id: string;
  transferId: string;
  transferReference: string;
  amountBSD: number;
  feeRefundedBSD: number;
  reason: string;
  status: 'EN_COURS' | 'APPROUVE' | 'REMBOURSE';
  requestedBy: string;
  approvedBy?: string;
  createdAt: string;
}

export interface CommissionRecord {
  id: string;
  transferId: string;
  transferReference: string;
  agentId: string;
  agentName: string;
  branchId: string;
  role: 'ENVOI' | 'PAIEMENT';
  amountBSD: number;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type:
    | 'NOUVEAU_TRANSFERT'
    | 'TRANSFERT_DISPONIBLE'
    | 'TRANSFERT_PAYE'
    | 'TRANSFERT_ANNULE'
    | 'TRANSFERT_SUSPENDU'
    | 'VERIFICATION'
    | 'ALERTE_CAISSE'
    | 'NOUVELLE_AGENCE'
    | 'NOUVEL_AGENT'
    | 'TAUX_MODIFIE';
  title: string;
  message: string;
  relatedId?: string;
  targetRoles: UserRole[];
  targetBranchId?: string;
  readBy: string[];
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  result: 'SUCCES' | 'REFUSE' | 'ERREUR';
  details: string;
  timestamp: string;
}

export interface ComplianceCheck {
  id: string;
  transferId?: string;
  transferReference?: string;
  customerId?: string;
  customerName?: string;
  checkType: 'PLAFOND' | 'KYC_DOCUMENT' | 'TRANSACTION_INHABITUELLE' | 'DOUBLE_PAIEMENT' | 'LISTE_RESTRICTION';
  severity: ComplianceSeverity;
  status: ComplianceStatus;
  summary: string;
  resolutionNote?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Complaint {
  id: string;
  ticketCode: string;
  transferReference?: string;
  customerName: string;
  phone: string;
  subject: string;
  description: string;
  status: 'OUVERTE' | 'EN_TRAITEMENT' | 'RESOLUE';
  assignedTo?: string;
  resolution?: string;
  createdAt: string;
}

export type AppPage =
  | 'dashboard'
  | 'transfers'
  | 'payout'
  | 'customers'
  | 'agencies'
  | 'agents'
  | 'finance'
  | 'reports'
  | 'compliance'
  | 'settings'
  | 'profile';

export interface PlatformState {
  company: CompanySettings;
  profiles: Profile[];
  branches: Branch[];
  agents: Agent[];
  customers: Customer[];
  beneficiaries: Beneficiary[];
  transfers: Transfer[];
  exchangeRates: ExchangeRate[];
  feeTiers: FeeTier[];
  cashRegisters: CashRegister[];
  cashMovements: CashMovement[];
  payouts: PayoutRecord[];
  refunds: RefundRecord[];
  commissions: CommissionRecord[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  complianceChecks: ComplianceCheck[];
  complaints: Complaint[];
}
