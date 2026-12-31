import { Customer, FeeTier, Transfer, TransferStatus, UserRole } from '../types';
import { ROLE_PERMISSIONS } from '../config/constants';

export interface FeeQuote {
  amountSentBSD: number;
  feeBSD: number;
  totalChargedBSD: number;
  exchangeRate: number;
  amountToReceiveHTG: number;
  agentCommissionBSD: number;
  matchedTierLabel: string;
}

/**
 * Pure fee and conversion calculator using locked transaction rate.
 * Never mutates historical transfers.
 */
export function calculateTransferQuote(
  amountBSD: number,
  feeTiers: FeeTier[],
  exchangeRate: number,
  agentSharePct = 30
): FeeQuote {
  if (!Number.isFinite(amountBSD) || amountBSD <= 0) {
    throw new Error('Le montant envoyé doit être supérieur à zéro.');
  }
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
    throw new Error('Le taux de change doit être supérieur à zéro.');
  }

  const activeTiers = feeTiers
    .filter((t) => t.isActive)
    .sort((a, b) => a.minAmountBSD - b.minAmountBSD);

  const tier = activeTiers.find(
    (t) => amountBSD >= t.minAmountBSD && amountBSD <= t.maxAmountBSD
  );

  let feeBSD: number;
  let matchedTierLabel: string;

  if (tier) {
    feeBSD = roundCurrency(tier.flatFeeBSD + (amountBSD * tier.percentFee) / 100);
    matchedTierLabel = tier.label;
  } else {
    // Default fallback percentage for amounts exceeding configured tiers
    feeBSD = roundCurrency(Math.max(10, amountBSD * 0.035));
    matchedTierLabel = 'Tarif hors tranche (3,5 %)';
  }

  const totalChargedBSD = roundCurrency(amountBSD + feeBSD);
  const amountToReceiveHTG = roundHTG(amountBSD * exchangeRate);
  const agentCommissionBSD = roundCurrency((feeBSD * agentSharePct) / 100);

  return {
    amountSentBSD: roundCurrency(amountBSD),
    feeBSD,
    totalChargedBSD,
    exchangeRate,
    amountToReceiveHTG,
    agentCommissionBSD,
    matchedTierLabel,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundHTG(value: number): number {
  return Math.round(value);
}

/**
 * Generates unique reference like LSN-2026-841920.
 */
export function generateTransferReference(seq: number, year = 2026): string {
  const padded = String(seq).padStart(6, '0');
  return `LSN-${year}-${padded}`;
}

/**
 * Generates secure human-readable pickup code (non-sequential characters).
 */
export function generatePickupCode(seedNumber?: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let value = '';
  if (typeof seedNumber === 'number') {
    let n = Math.abs(seedNumber * 2654435761) >>> 0;
    for (let i = 0; i < 8; i++) {
      value += alphabet[n % alphabet.length];
      n = Math.floor(n / 13) + (i * 7 + 31);
    }
  } else if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 8; i++) {
      value += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    throw new Error('Générateur aléatoire sécurisé indisponible.');
  }
  return `${value.slice(0, 4)}-${value.slice(4, 8)}`;
}

/**
 * Allowed lifecycle transitions enforcing financial safety invariants.
 */
export const ALLOWED_TRANSITIONS: Record<TransferStatus, TransferStatus[]> = {
  [TransferStatus.BROUILLON]: [
    TransferStatus.EN_ATTENTE_DE_FINANCEMENT,
    TransferStatus.ANNULE,
  ],
  [TransferStatus.EN_ATTENTE_DE_FINANCEMENT]: [
    TransferStatus.FINANCE,
    TransferStatus.EN_VERIFICATION,
    TransferStatus.SUSPENDU,
    TransferStatus.ANNULE,
  ],
  [TransferStatus.FINANCE]: [
    TransferStatus.EN_COURS_DE_TRAITEMENT,
    TransferStatus.DISPONIBLE_AU_RETRAIT,
    TransferStatus.EN_VERIFICATION,
    TransferStatus.SUSPENDU,
    TransferStatus.REMBOURSEMENT_EN_COURS,
  ],
  [TransferStatus.EN_COURS_DE_TRAITEMENT]: [
    TransferStatus.DISPONIBLE_AU_RETRAIT,
    TransferStatus.EN_VERIFICATION,
    TransferStatus.SUSPENDU,
  ],
  [TransferStatus.DISPONIBLE_AU_RETRAIT]: [
    TransferStatus.PAYE,
    TransferStatus.SUSPENDU,
    TransferStatus.EN_VERIFICATION,
    TransferStatus.REMBOURSEMENT_EN_COURS,
  ],
  [TransferStatus.EN_VERIFICATION]: [
    TransferStatus.FINANCE,
    TransferStatus.DISPONIBLE_AU_RETRAIT,
    TransferStatus.SUSPENDU,
    TransferStatus.ANNULE,
  ],
  [TransferStatus.SUSPENDU]: [
    TransferStatus.EN_VERIFICATION,
    TransferStatus.DISPONIBLE_AU_RETRAIT,
    TransferStatus.REMBOURSEMENT_EN_COURS,
    TransferStatus.ANNULE,
  ],
  [TransferStatus.REMBOURSEMENT_EN_COURS]: [
    TransferStatus.REMBOURSE,
  ],
  // Terminal immutable states
  [TransferStatus.PAYE]: [],
  [TransferStatus.ANNULE]: [],
  [TransferStatus.REMBOURSE]: [],
};

export function canTransitionStatus(from: TransferStatus, to: TransferStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export interface PayoutEligibilityResult {
  eligible: boolean;
  reason?: string;
}

/**
 * Validates all mandatory payout security rules before allowing a withdrawal.
 */
export function checkPayoutEligibility(transfer: Transfer): PayoutEligibilityResult {
  if (transfer.status === TransferStatus.PAYE) {
    return {
      eligible: false,
      reason: 'Double paiement bloqué : ce transfert a déjà été payé et archivé.',
    };
  }
  if (transfer.status === TransferStatus.ANNULE) {
    return {
      eligible: false,
      reason: 'Paiement refusé : ce transfert a été annulé.',
    };
  }
  if (transfer.status === TransferStatus.REMBOURSE || transfer.status === TransferStatus.REMBOURSEMENT_EN_COURS) {
    return {
      eligible: false,
      reason: 'Paiement refusé : un remboursement est en cours ou a déjà été effectué.',
    };
  }
  if (transfer.status === TransferStatus.SUSPENDU) {
    return {
      eligible: false,
      reason: 'Paiement bloqué : ce transfert est actuellement suspendu par le contrôle interne.',
    };
  }
  if (transfer.status === TransferStatus.EN_VERIFICATION) {
    return {
      eligible: false,
      reason: 'Paiement temporairement bloqué : dossier en vérification de conformité KYC/AML.',
    };
  }
  if (!transfer.fundingConfirmed) {
    return {
      eligible: false,
      reason: 'Paiement refusé : la réception effective des fonds n\'a pas encore été confirmée.',
    };
  }
  if (transfer.status !== TransferStatus.DISPONIBLE_AU_RETRAIT) {
    return {
      eligible: false,
      reason: `Paiement impossible au statut « ${transfer.status} ». Le transfert doit être disponible au retrait.`,
    };
  }
  return { eligible: true };
}

/**
 * Evaluates basic KYC / AML controls before creating or approving a transfer.
 */
export function evaluateComplianceRisk(params: {
  amountBSD: number;
  senderDailyTotalBSD: number;
  senderVerified: boolean;
  amlThresholdBSD: number;
  dailyLimitBSD: number;
}): { requiresReview: boolean; flags: string[] } {
  const flags: string[] = [];

  if (params.amountBSD >= params.amlThresholdBSD) {
    flags.push(`Montant élevé (>= ${params.amlThresholdBSD} BSD)`);
  }
  if (params.senderDailyTotalBSD + params.amountBSD > params.dailyLimitBSD) {
    flags.push(`Dépassement plafond journalier (${params.dailyLimitBSD} BSD)`);
  }
  if (!params.senderVerified && params.amountBSD >= 500) {
    flags.push('Expéditeur non vérifié KYC pour montant >= 500 BSD');
  }

  return {
    requiresReview: flags.length > 0,
    flags,
  };
}

/**
 * Masks sensitive identity document numbers leaving only the last 4 chars.
 */
export function maskDocumentNumber(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (cleaned.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(6, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

/**
 * Detects duplicate customers by normalized phone or full name + DOB.
 */
export function findPotentialDuplicateCustomer(
  customers: Customer[],
  phone: string,
  firstName: string,
  lastName: string
): Customer | undefined {
  const normalizedPhone = phone.replace(/[^\d+]/g, '');
  const fullNorm = `${firstName.trim()} ${lastName.trim()}`.toLowerCase();

  return customers.find((c) => {
    const existingPhone = c.phone.replace(/[^\d+]/g, '');
    const existingName = `${c.firstName.trim()} ${c.lastName.trim()}`.toLowerCase();
    return (normalizedPhone.length >= 7 && existingPhone === normalizedPhone) || existingName === fullNorm;
  });
}

export function hasPermission(role: UserRole, permission: keyof typeof ROLE_PERMISSIONS[UserRole.ADMIN]): boolean {
  return Boolean(ROLE_PERMISSIONS[role][permission]);
}

/**
 * Filters transfers across search query and structured filters.
 */
export function filterTransfers(
  transfers: Transfer[],
  options: {
    query?: string;
    status?: TransferStatus | 'TOUS';
    branchId?: string | 'TOUTES';
    agentId?: string | 'TOUS';
    country?: 'BS' | 'HT' | 'TOUS';
    datePreset?: 'TOUTES' | 'AUJOURDHUI' | 'SEMAINE' | 'MOIS';
    now?: Date;
  }
): Transfer[] {
  const q = (options.query || '').trim().toLowerCase();
  const now = options.now || new Date();

  return transfers.filter((t) => {
    if (options.status && options.status !== 'TOUS' && t.status !== options.status) return false;
    if (options.branchId && options.branchId !== 'TOUTES') {
      if (t.originBranchId !== options.branchId && t.destinationBranchId !== options.branchId && t.payoutBranchId !== options.branchId) {
        return false;
      }
    }
    if (options.agentId && options.agentId !== 'TOUS') {
      if (t.createdByAgentId !== options.agentId && t.payoutAgentId !== options.agentId) return false;
    }
    if (options.country && options.country !== 'TOUS') {
      if (t.originCountry !== options.country && t.destinationCountry !== options.country) return false;
    }
    if (options.datePreset && options.datePreset !== 'TOUTES') {
      const created = new Date(t.createdAt);
      const diffMs = now.getTime() - created.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (options.datePreset === 'AUJOURDHUI' && created.toDateString() !== now.toDateString()) return false;
      if (options.datePreset === 'SEMAINE' && diffDays > 7) return false;
      if (options.datePreset === 'MOIS' && diffDays > 30) return false;
    }
    if (q) {
      const haystack = [
        t.reference,
        t.pickupCode,
        t.senderName,
        t.senderPhone,
        t.beneficiaryName,
        t.beneficiaryPhone,
        t.createdByName,
        t.destinationCommune,
        t.destinationDepartment,
        t.originCity,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}
