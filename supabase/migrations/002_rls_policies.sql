-- =============================================================================
-- LIAISON TRANSFERT — Migration 002 : Row Level Security (RLS) stricte
-- =============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Helpers
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS app_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_user_branch()
RETURNS UUID AS $$
  SELECT branch_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- profiles
CREATE POLICY "profiles_select" ON profiles FOR SELECT
  USING (id = auth.uid() OR current_user_role() IN ('SUPER_ADMIN', 'ADMIN'));
CREATE POLICY "profiles_manage_superadmin" ON profiles FOR ALL
  USING (current_user_role() = 'SUPER_ADMIN');

-- branches
CREATE POLICY "branches_read_auth" ON branches FOR SELECT
  USING (auth.uid() IS NOT NULL);
CREATE POLICY "branches_write_admin" ON branches FOR ALL
  USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN'));

-- transfers : agent ne voit que son agence d'envoi ou de retrait
CREATE POLICY "transfers_select_scoped" ON transfers FOR SELECT
  USING (
    current_user_role() IN ('SUPER_ADMIN', 'ADMIN')
    OR origin_branch_id = current_user_branch()
    OR destination_branch_id = current_user_branch()
    OR payout_branch_id = current_user_branch()
  );
CREATE POLICY "transfers_insert_agent" ON transfers FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND origin_branch_id = current_user_branch()
  );
CREATE POLICY "transfers_update_admin" ON transfers FOR UPDATE
  USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN'));

-- cash_registers & cash_movements : cloisonnés par agence
CREATE POLICY "cash_registers_scoped" ON cash_registers FOR SELECT
  USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN') OR branch_id = current_user_branch());
CREATE POLICY "cash_movements_scoped" ON cash_movements FOR SELECT
  USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN') OR branch_id = current_user_branch());

-- audit_logs : lecture réservée Admin / Super Admin, insertion autorisée via backend, aucune mise à jour/suppression
CREATE POLICY "audit_select_admin" ON audit_logs FOR SELECT
  USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN'));
CREATE POLICY "audit_insert_auth" ON audit_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- system_settings : paramètres techniques réservés au Super Admin
CREATE POLICY "settings_read" ON system_settings FOR SELECT
  USING (NOT restricted_to_super_admin OR current_user_role() = 'SUPER_ADMIN');
CREATE POLICY "settings_write_superadmin" ON system_settings FOR ALL
  USING (current_user_role() = 'SUPER_ADMIN');

-- exchange_rates & transaction_fees
CREATE POLICY "rates_read_all" ON exchange_rates FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "rates_write_admin" ON exchange_rates FOR ALL USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN'));
CREATE POLICY "fees_read_all" ON transaction_fees FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "fees_write_admin" ON transaction_fees FOR ALL USING (current_user_role() IN ('SUPER_ADMIN', 'ADMIN'));
