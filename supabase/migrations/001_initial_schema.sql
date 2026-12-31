-- =============================================================================
-- LIAISON TRANSFERT (BAHAMAS BSD -> HAÏTI HTG)
-- Migration 001 : Schéma PostgreSQL complet (23 tables + index + fonctions atomiques)
-- Développeur principal & Super Admin : ING. Worvensky-Wadson PIERRE
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Types énumérés
CREATE TYPE app_role AS ENUM ('SUPER_ADMIN', 'ADMIN', 'AGENT');
CREATE TYPE country_code AS ENUM ('BS', 'HT');
CREATE TYPE currency_code AS ENUM ('BSD', 'HTG');
CREATE TYPE transfer_status AS ENUM (
  'BROUILLON',
  'EN_ATTENTE_DE_FINANCEMENT',
  'FINANCÉ',
  'EN_COURS_DE_TRAITEMENT',
  'DISPONIBLE_AU_RETRAIT',
  'PAYÉ',
  'ANNULÉ',
  'SUSPENDU',
  'EN_VÉRIFICATION',
  'REMBOURSEMENT_EN_COURS',
  'REMBOURSÉ'
);
CREATE TYPE verification_status AS ENUM ('VERIFIE', 'EN_ATTENTE', 'REJETE', 'A_COMPLETER');

-- 1. roles
CREATE TABLE roles (
  id app_role PRIMARY KEY,
  label TEXT NOT NULL,
  description TEXT NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. permissions
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role app_role NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL,
  allowed BOOLEAN NOT NULL DEFAULT false,
  UNIQUE(role, permission_key)
);

-- 3. companies
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commercial_name TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  tagline TEXT,
  support_phone_bs TEXT,
  support_phone_ht TEXT,
  support_email TEXT,
  headquarters TEXT,
  environment TEXT NOT NULL CHECK (environment IN ('TEST', 'PRODUCTION')) DEFAULT 'TEST',
  lead_developer TEXT NOT NULL DEFAULT 'ING. Worvensky-Wadson PIERRE',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. branches
CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  country country_code NOT NULL,
  department TEXT NOT NULL,
  city TEXT NOT NULL,
  commune TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  manager_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('OPERATIONNELLE', 'MAINTENANCE', 'FERMEE')) DEFAULT 'OPERATIONNELLE',
  cash_balance_bsd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (cash_balance_bsd >= 0),
  cash_balance_htg NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (cash_balance_htg >= 0),
  latitude NUMERIC(9,6),
  longitude NUMERIC(9,6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. profiles (lié à auth.users de Supabase Auth)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role app_role NOT NULL DEFAULT 'AGENT',
  phone TEXT,
  address TEXT,
  country country_code NOT NULL DEFAULT 'BS',
  city TEXT,
  branch_id UUID REFERENCES branches(id),
  avatar_url TEXT,
  status TEXT NOT NULL CHECK (status IN ('ACTIF', 'SUSPENDU')) DEFAULT 'ACTIF',
  protected_account BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. agents
CREATE TABLE agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE RESTRICT,
  agent_code TEXT NOT NULL UNIQUE,
  branch_id UUID NOT NULL REFERENCES branches(id),
  login_identifier TEXT NOT NULL UNIQUE,
  can_send BOOLEAN NOT NULL DEFAULT true,
  can_payout BOOLEAN NOT NULL DEFAULT true,
  can_confirm_funding BOOLEAN NOT NULL DEFAULT true,
  can_declare_cash BOOLEAN NOT NULL DEFAULT true,
  commission_balance_bsd NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('ACTIF', 'SUSPENDU')) DEFAULT 'ACTIF',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. customers
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_code TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth DATE,
  phone TEXT NOT NULL,
  address TEXT,
  country country_code NOT NULL,
  city TEXT,
  verification_status verification_status NOT NULL DEFAULT 'EN_ATTENTE',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_name ON customers(lower(last_name), lower(first_name));

-- 8. identity_documents (documents protégés dans bucket privé Supabase Storage)
CREATE TABLE identity_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('PASSEPORT', 'CIN_HT', 'PERMIS_CONDUIRE', 'CARTE_RESIDENT')),
  number_masked TEXT NOT NULL,
  number_hash TEXT NOT NULL,
  storage_path TEXT,
  issuing_country country_code NOT NULL,
  expires_at DATE,
  verified BOOLEAN NOT NULL DEFAULT false,
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. beneficiaries
CREATE TABLE beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  country country_code NOT NULL DEFAULT 'HT',
  department TEXT NOT NULL,
  commune TEXT NOT NULL,
  preferred_branch_id UUID REFERENCES branches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. exchange_rates (historisé, jamais appliqué rétroactivement)
CREATE TABLE exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_currency currency_code NOT NULL DEFAULT 'BSD',
  to_currency currency_code NOT NULL DEFAULT 'HTG',
  rate NUMERIC(12,4) NOT NULL CHECK (rate > 0),
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  set_by UUID REFERENCES profiles(id),
  note TEXT,
  is_current BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX idx_exchange_rate_current ON exchange_rates(from_currency, to_currency) WHERE is_current = true;

-- 11. transaction_fees
CREATE TABLE transaction_fees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  min_amount_bsd NUMERIC(12,2) NOT NULL CHECK (min_amount_bsd >= 0),
  max_amount_bsd NUMERIC(12,2) NOT NULL CHECK (max_amount_bsd > min_amount_bsd),
  flat_fee_bsd NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (flat_fee_bsd >= 0),
  percent_fee NUMERIC(6,3) NOT NULL DEFAULT 0 CHECK (percent_fee >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. transfers
CREATE TABLE transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  pickup_code_hash TEXT NOT NULL,
  pickup_code_hint TEXT NOT NULL,
  sender_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  origin_country country_code NOT NULL DEFAULT 'BS',
  origin_city TEXT NOT NULL,
  origin_branch_id UUID NOT NULL REFERENCES branches(id),
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE RESTRICT,
  destination_country country_code NOT NULL DEFAULT 'HT',
  destination_department TEXT NOT NULL,
  destination_commune TEXT NOT NULL,
  destination_branch_id UUID REFERENCES branches(id),
  amount_sent_bsd NUMERIC(14,2) NOT NULL CHECK (amount_sent_bsd > 0),
  fee_bsd NUMERIC(12,2) NOT NULL CHECK (fee_bsd >= 0),
  total_charged_bsd NUMERIC(14,2) NOT NULL CHECK (total_charged_bsd >= amount_sent_bsd),
  exchange_rate_id UUID NOT NULL REFERENCES exchange_rates(id),
  exchange_rate_applied NUMERIC(12,4) NOT NULL CHECK (exchange_rate_applied > 0),
  amount_to_receive_htg NUMERIC(16,2) NOT NULL CHECK (amount_to_receive_htg > 0),
  agent_commission_bsd NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_by_agent_id UUID NOT NULL REFERENCES agents(id),
  funding_confirmed BOOLEAN NOT NULL DEFAULT false,
  funding_channel TEXT,
  funding_reference TEXT,
  funding_confirmed_by UUID REFERENCES profiles(id),
  funding_confirmed_at TIMESTAMPTZ,
  payout_agent_id UUID REFERENCES agents(id),
  payout_branch_id UUID REFERENCES branches(id),
  paid_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  status transfer_status NOT NULL DEFAULT 'EN_ATTENTE_DE_FINANCEMENT',
  compliance_flag TEXT,
  is_test_data BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'PAYÉ' OR (funding_confirmed = true AND paid_at IS NOT NULL))
);
CREATE INDEX idx_transfers_status ON transfers(status);
CREATE INDEX idx_transfers_origin_branch ON transfers(origin_branch_id);
CREATE INDEX idx_transfers_dest_branch ON transfers(destination_branch_id);
CREATE INDEX idx_transfers_created_at ON transfers(created_at DESC);

-- 13. transfer_status_history
CREATE TABLE transfer_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id UUID NOT NULL REFERENCES transfers(id) ON DELETE RESTRICT,
  from_status transfer_status,
  to_status transfer_status NOT NULL,
  actor_id UUID REFERENCES profiles(id),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. cash_registers
CREATE TABLE cash_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES branches(id),
  label TEXT NOT NULL,
  currency currency_code NOT NULL,
  opening_balance NUMERIC(16,2) NOT NULL DEFAULT 0,
  current_balance NUMERIC(16,2) NOT NULL DEFAULT 0,
  expected_balance NUMERIC(16,2) NOT NULL DEFAULT 0,
  discrepancy NUMERIC(16,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('OUVERTE', 'FERMEE')) DEFAULT 'OUVERTE',
  last_reconciled_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. cash_movements (registre comptable immuable)
CREATE TABLE cash_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  register_id UUID NOT NULL REFERENCES cash_registers(id),
  branch_id UUID NOT NULL REFERENCES branches(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('ENTREE', 'SORTIE', 'AJUSTEMENT', 'COMMISSION')),
  currency currency_code NOT NULL,
  amount NUMERIC(16,2) NOT NULL CHECK (amount > 0),
  reference TEXT NOT NULL,
  description TEXT NOT NULL,
  actor_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. payouts (contrainte UNIQUE garantit 1 seul paiement par transfert)
CREATE TABLE payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id UUID NOT NULL UNIQUE REFERENCES transfers(id) ON DELETE RESTRICT,
  branch_id UUID NOT NULL REFERENCES branches(id),
  agent_id UUID NOT NULL REFERENCES agents(id),
  beneficiary_name TEXT NOT NULL,
  id_type TEXT NOT NULL,
  id_number_masked TEXT NOT NULL,
  amount_paid_htg NUMERIC(16,2) NOT NULL CHECK (amount_paid_htg > 0),
  currency currency_code NOT NULL DEFAULT 'HTG',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. refunds
CREATE TABLE refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id UUID NOT NULL REFERENCES transfers(id) ON DELETE RESTRICT,
  amount_bsd NUMERIC(14,2) NOT NULL CHECK (amount_bsd > 0),
  fee_refunded_bsd NUMERIC(12,2) NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('EN_COURS', 'APPROUVE', 'REMBOURSE')) DEFAULT 'EN_COURS',
  requested_by UUID REFERENCES profiles(id),
  approved_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 18. commissions
CREATE TABLE commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id UUID NOT NULL REFERENCES transfers(id) ON DELETE RESTRICT,
  agent_id UUID NOT NULL REFERENCES agents(id),
  branch_id UUID NOT NULL REFERENCES branches(id),
  commission_role TEXT NOT NULL CHECK (commission_role IN ('ENVOI', 'PAIEMENT')),
  amount_bsd NUMERIC(12,2) NOT NULL CHECK (amount_bsd >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 19. notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notif_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_id UUID,
  target_roles app_role[] NOT NULL,
  target_branch_id UUID REFERENCES branches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 20. audit_logs (append-only, non modifiable)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id),
  actor_name TEXT NOT NULL,
  actor_role app_role NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  old_values JSONB,
  new_values JSONB,
  result TEXT NOT NULL CHECK (result IN ('SUCCES', 'REFUSE', 'ERREUR')),
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_time ON audit_logs(created_at DESC);

-- 21. compliance_checks
CREATE TABLE compliance_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id UUID REFERENCES transfers(id),
  customer_id UUID REFERENCES customers(id),
  check_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('FAIBLE', 'MOYENNE', 'ELEVEE', 'CRITIQUE')),
  status TEXT NOT NULL CHECK (status IN ('OUVERTE', 'EN_COURS', 'RESOLUE', 'BLOQUEE')) DEFAULT 'OUVERTE',
  summary TEXT NOT NULL,
  resolution_note TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 22. complaints
CREATE TABLE complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT NOT NULL UNIQUE,
  transfer_reference TEXT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('OUVERTE', 'EN_TRAITEMENT', 'RESOLUE')) DEFAULT 'OUVERTE',
  assigned_to UUID REFERENCES profiles(id),
  resolution TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 23. system_settings
CREATE TABLE system_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value JSONB NOT NULL,
  restricted_to_super_admin BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- PROTECTIONS & FONCTIONS ATOMIQUES ANTI-DOUBLE-PAIEMENT
-- =============================================================================

-- Empêcher la suppression ou modification du Super Administrateur protégé
CREATE OR REPLACE FUNCTION protect_super_admin()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.protected_account = true THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Le compte Super Administrateur protégé ne peut pas être supprimé.';
    END IF;
    IF NEW.role <> 'SUPER_ADMIN' OR NEW.status <> 'ACTIF' THEN
      RAISE EXCEPTION 'Les privilèges du Super Administrateur protégé ne peuvent pas être modifiés.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_protect_super_admin
BEFORE UPDATE OR DELETE ON profiles
FOR EACH ROW EXECUTE FUNCTION protect_super_admin();

-- Empêcher toute altération ou suppression des journaux d'audit
CREATE OR REPLACE FUNCTION block_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Le journal d''audit est immuable et ne peut être ni modifié ni supprimé.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_immutable_audit
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION block_audit_mutation();

-- Paiement atomique avec verrou FOR UPDATE (empêche le double paiement concurrent)
CREATE OR REPLACE FUNCTION process_transfer_payout(
  p_transfer_id UUID,
  p_branch_id UUID,
  p_agent_id UUID,
  p_id_type TEXT,
  p_id_number_masked TEXT
)
RETURNS payouts AS $$
DECLARE
  v_transfer transfers%ROWTYPE;
  v_payout payouts%ROWTYPE;
BEGIN
  SELECT * INTO v_transfer FROM transfers WHERE id = p_transfer_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transfert introuvable.';
  END IF;

  IF v_transfer.status = 'PAYÉ' THEN
    RAISE EXCEPTION 'Double paiement bloqué : ce transfert a déjà été payé.';
  END IF;

  IF v_transfer.funding_confirmed = false OR v_transfer.status <> 'DISPONIBLE_AU_RETRAIT' THEN
    RAISE EXCEPTION 'Transfert non éligible au retrait (statut actuel: %).', v_transfer.status;
  END IF;

  INSERT INTO payouts (
    transfer_id, branch_id, agent_id, beneficiary_name, id_type, id_number_masked, amount_paid_htg
  ) VALUES (
    v_transfer.id, p_branch_id, p_agent_id,
    (SELECT full_name FROM beneficiaries WHERE id = v_transfer.beneficiary_id),
    p_id_type, p_id_number_masked, v_transfer.amount_to_receive_htg
  ) RETURNING * INTO v_payout;

  UPDATE transfers
  SET status = 'PAYÉ',
      payout_agent_id = p_agent_id,
      payout_branch_id = p_branch_id,
      paid_at = now(),
      updated_at = now()
  WHERE id = v_transfer.id;

  INSERT INTO transfer_status_history (transfer_id, from_status, to_status, actor_id, note)
  VALUES (v_transfer.id, v_transfer.status, 'PAYÉ', auth.uid(), 'Retrait confirmé et pièce vérifiée');

  RETURN v_payout;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
