-- =============================================================================
-- LIAISON TRANSFERT — Données de démonstration (MODE TEST UNIQUEMENT)
-- =============================================================================

INSERT INTO roles (id, label, description) VALUES
  ('SUPER_ADMIN', 'Super Administrateur', 'Privilèges techniques globaux — ING. Worvensky-Wadson PIERRE'),
  ('ADMIN', 'Administrateur Propriétaire', 'Gestion commerciale, trésorerie, taux et réseau d''agences'),
  ('AGENT', 'Agent Opérationnel', 'Envoi et retrait dans le périmètre de son agence')
ON CONFLICT (id) DO NOTHING;

INSERT INTO companies (commercial_name, legal_name, tagline, support_phone_bs, support_phone_ht, support_email, headquarters, environment)
VALUES (
  'Liaison Transfert',
  'Liaison Financial Services Ltd (MODE TEST)',
  'Corridor sécurisé Bahamas — Haïti',
  '+1 (242) 555-0190',
  '+509 2811-0190',
  'support@liaisontransfert.example',
  'Nassau, New Providence, Bahamas',
  'TEST'
);

INSERT INTO branches (code, name, country, department, city, commune, address, phone, manager_name, cash_balance_bsd, cash_balance_htg, latitude, longitude) VALUES
  ('BS-NAS-01', 'Agence Nassau Bay Street', 'BS', 'New Providence', 'Nassau', 'Bay Street', '142 Bay Street, Nassau', '+1-242-555-0101', 'Patrick Desir', 18450.00, 0, 25.0782, -77.3385),
  ('BS-FPO-02', 'Agence Freeport Mall', 'BS', 'Grand Bahama', 'Freeport', 'Freeport', '48 Pioneer''s Way, Freeport', '+1-242-555-0102', 'Natacha Pierre', 11200.00, 0, 26.5333, -78.7000),
  ('HT-PAP-01', 'Agence Port-au-Prince Champ-de-Mars', 'HT', 'Ouest', 'Port-au-Prince', 'Port-au-Prince', '24 Rue Capois, Port-au-Prince', '+509-2811-0101', 'Jean-Luc Moïse', 0, 2450000, 18.5435, -72.3388),
  ('HT-CAP-02', 'Agence Cap-Haïtien Boulevard', 'HT', 'Nord', 'Cap-Haïtien', 'Cap-Haïtien', '18 Rue 12 A, Cap-Haïtien', '+509-2811-0102', 'Mireille François', 0, 1380000, 19.7594, -72.1982),
  ('HT-CAY-03', 'Agence Les Cayes Centre', 'HT', 'Sud', 'Les Cayes', 'Les Cayes', '9 Rue Nicolas Geffrard, Les Cayes', '+509-2811-0103', 'Widler Antoine', 0, 890000, 18.1933, -73.7460),
  ('HT-GON-04', 'Agence Gonaïves Indépendance', 'HT', 'Artibonite', 'Gonaïves', 'Gonaïves', '112 Rue Louverture, Gonaïves', '+509-2811-0104', 'Fabiola Laurent', 0, 740000, 19.4466, -72.6884)
ON CONFLICT (code) DO NOTHING;

INSERT INTO transaction_fees (label, min_amount_bsd, max_amount_bsd, flat_fee_bsd, percent_fee) VALUES
  ('1 à 100 BSD', 1, 100, 5.00, 0.000),
  ('101 à 500 BSD', 101, 500, 6.00, 2.000),
  ('501 à 1 500 BSD', 501, 1500, 8.00, 2.500),
  ('1 501 à 5 000 BSD', 1501, 5000, 12.00, 2.200);
