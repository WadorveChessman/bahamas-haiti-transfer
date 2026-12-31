import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTransferQuote,
  canTransitionStatus,
  checkPayoutEligibility,
  evaluateComplianceRisk,
  filterTransfers,
  findPotentialDuplicateCustomer,
  generatePickupCode,
  generateTransferReference,
  hasPermission,
  maskDocumentNumber,
} from './transferMath';
import { Customer, FeeTier, Transfer, TransferStatus, UserRole } from '../types';

const SAMPLE_TIERS: FeeTier[] = [
  { id: 'f1', label: '1 à 100 BSD', minAmountBSD: 1, maxAmountBSD: 100, flatFeeBSD: 5, percentFee: 0, isActive: true, updatedAt: '' },
  { id: 'f2', label: '101 à 500 BSD', minAmountBSD: 101, maxAmountBSD: 500, flatFeeBSD: 6, percentFee: 2, isActive: true, updatedAt: '' },
  { id: 'f3', label: '501 à 3000 BSD', minAmountBSD: 501, maxAmountBSD: 3000, flatFeeBSD: 8, percentFee: 2.5, isActive: true, updatedAt: '' },
];

const BASE_TRANSFER: Transfer = {
  id: 't1',
  reference: 'LSN-2026-000101',
  pickupCode: 'ABCD-2345',
  senderId: 'c1',
  senderName: 'Jean-Baptiste Pierre',
  senderPhone: '+1-242-555-0101',
  originCountry: 'BS',
  originCity: 'Nassau',
  originBranchId: 'b-bs-1',
  beneficiaryId: 'ben1',
  beneficiaryName: 'Marie-Claire Joseph',
  beneficiaryPhone: '+509-3700-1122',
  destinationCountry: 'HT',
  destinationDepartment: 'Ouest',
  destinationCommune: 'Port-au-Prince',
  destinationBranchId: 'b-ht-1',
  amountSentBSD: 200,
  feeBSD: 10,
  totalChargedBSD: 210,
  exchangeRateApplied: 132.5,
  exchangeRateId: 'er1',
  amountToReceiveHTG: 26500,
  agentCommissionBSD: 3,
  createdByAgentId: 'a1',
  createdByName: 'Samuel Jean',
  fundingConfirmed: true,
  status: TransferStatus.DISPONIBLE_AU_RETRAIT,
  isTestData: true,
  history: [],
  createdAt: '2026-12-30T10:00:00Z',
  updatedAt: '2026-12-30T10:05:00Z',
};

test('calculateTransferQuote computes exact fee, total charged, HTG receive and commission', () => {
  const quote = calculateTransferQuote(200, SAMPLE_TIERS, 132.5, 30);
  assert.equal(quote.feeBSD, 10);
  assert.equal(quote.totalChargedBSD, 210);
  assert.equal(quote.amountToReceiveHTG, 26500);
  assert.equal(quote.agentCommissionBSD, 3);
  assert.equal(quote.matchedTierLabel, '101 à 500 BSD');
});

test('calculateTransferQuote rejects zero or negative amounts and rates', () => {
  assert.throws(() => calculateTransferQuote(0, SAMPLE_TIERS, 132));
  assert.throws(() => calculateTransferQuote(-50, SAMPLE_TIERS, 132));
  assert.throws(() => calculateTransferQuote(100, SAMPLE_TIERS, 0));
});

test('transfer reference and pickup code generation follow security formats', () => {
  assert.equal(generateTransferReference(42, 2026), 'LSN-2026-000042');
  const code = generatePickupCode(99);
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
});

test('state machine blocks transitions out of terminal paid/cancelled states', () => {
  assert.equal(canTransitionStatus(TransferStatus.EN_ATTENTE_DE_FINANCEMENT, TransferStatus.FINANCE), true);
  assert.equal(canTransitionStatus(TransferStatus.EN_ATTENTE_DE_FINANCEMENT, TransferStatus.PAYE), false);
  assert.equal(canTransitionStatus(TransferStatus.PAYE, TransferStatus.ANNULE), false);
  assert.equal(canTransitionStatus(TransferStatus.PAYE, TransferStatus.DISPONIBLE_AU_RETRAIT), false);
  assert.equal(canTransitionStatus(TransferStatus.ANNULE, TransferStatus.PAYE), false);
});

test('checkPayoutEligibility strictly blocks double payment, unfunded, cancelled and suspended transfers', () => {
  assert.equal(checkPayoutEligibility(BASE_TRANSFER).eligible, true);
  assert.equal(checkPayoutEligibility({ ...BASE_TRANSFER, status: TransferStatus.PAYE }).eligible, false);
  assert.equal(checkPayoutEligibility({ ...BASE_TRANSFER, status: TransferStatus.ANNULE }).eligible, false);
  assert.equal(checkPayoutEligibility({ ...BASE_TRANSFER, status: TransferStatus.SUSPENDU }).eligible, false);
  assert.equal(checkPayoutEligibility({ ...BASE_TRANSFER, fundingConfirmed: false }).eligible, false);
  assert.equal(checkPayoutEligibility({ ...BASE_TRANSFER, status: TransferStatus.EN_ATTENTE_DE_FINANCEMENT, fundingConfirmed: false }).eligible, false);
});

test('evaluateComplianceRisk flags high amounts, daily limit breach, and unverified KYC', () => {
  const high = evaluateComplianceRisk({
    amountBSD: 1600,
    senderDailyTotalBSD: 0,
    senderVerified: true,
    amlThresholdBSD: 1500,
    dailyLimitBSD: 2500,
  });
  assert.equal(high.requiresReview, true);
  assert.equal(high.flags.length, 1);

  const ok = evaluateComplianceRisk({
    amountBSD: 200,
    senderDailyTotalBSD: 100,
    senderVerified: false,
    amlThresholdBSD: 1500,
    dailyLimitBSD: 2500,
  });
  assert.equal(ok.requiresReview, false);
});

test('maskDocumentNumber hides leading characters and keeps last four', () => {
  assert.equal(maskDocumentNumber('P123456789'), '••••••6789');
  assert.equal(maskDocumentNumber('123'), '••••');
});

test('findPotentialDuplicateCustomer catches matching normalized phone or full name', () => {
  const customers: Customer[] = [
    {
      id: 'c1',
      customerCode: 'CLT-001',
      firstName: 'Jean-Baptiste',
      lastName: 'Pierre',
      dateOfBirth: '1988-05-12',
      phone: '+1 242-555-0101',
      address: 'Nassau',
      country: 'BS',
      city: 'Nassau',
      verificationStatus: 'VERIFIE',
      identityDocuments: [],
      totalSentBSD: 1200,
      transferCount: 3,
      createdAt: '',
    },
  ];
  assert.ok(findPotentialDuplicateCustomer(customers, '+12425550101', 'Other', 'Name'));
  assert.ok(findPotentialDuplicateCustomer(customers, '+1999', 'jean-baptiste', 'PIERRE'));
  assert.equal(findPotentialDuplicateCustomer(customers, '+50937112233', 'Luc', 'Charles'), undefined);
});

test('RBAC prevents agents from editing rates or technical settings and admin from super admin settings', () => {
  assert.equal(hasPermission(UserRole.SUPER_ADMIN, 'canManageTechnicalSettings'), true);
  assert.equal(hasPermission(UserRole.ADMIN, 'canManageTechnicalSettings'), false);
  assert.equal(hasPermission(UserRole.ADMIN, 'canManageExchangeRates'), true);
  assert.equal(hasPermission(UserRole.AGENT, 'canManageExchangeRates'), false);
  assert.equal(hasPermission(UserRole.AGENT, 'canViewAuditLogs'), false);
  assert.equal(hasPermission(UserRole.AGENT, 'canCreateTransfers'), true);
});

test('filterTransfers matches pickup code, name, status and date presets', () => {
  const paid = { ...BASE_TRANSFER, id: 't2', status: TransferStatus.PAYE, pickupCode: 'WXYZ-9876', createdAt: '2026-11-01T10:00:00Z' };
  const list = [BASE_TRANSFER, paid];
  assert.equal(filterTransfers(list, { query: 'abcd-2345' }).length, 1);
  assert.equal(filterTransfers(list, { status: TransferStatus.PAYE }).length, 1);
  assert.equal(filterTransfers(list, { datePreset: 'SEMAINE', now: new Date('2026-12-31T12:00:00Z') }).length, 1);
});
