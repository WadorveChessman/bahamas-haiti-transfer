# Liaison Transfert — Plateforme Bahamas (BSD) ↔ Haïti (HTG)

Plateforme web mobile PWA professionnelle de gestion des transferts d'argent internationaux entre les Bahamas et Haïti (MVP **MODE TEST**).

**Développeur principal & Super Administrateur :** ING. Worvensky-Wadson PIERRE

## Architecture

- **Frontend** : React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, `vite-plugin-pwa`.
- **Base de données & Sécurité** : Schéma PostgreSQL complet pour Supabase (23 tables, index, contraintes, déclencheurs d'immuabilité d'audit, protection du Super Admin et RPC atomique anti-double-paiement `process_transfer_payout`).
- **Backend sécurisé** : Modèles Supabase Edge Functions (`confirm-funding`, `process-payout`).
- **Hébergement statique** : GitHub Actions vers GitHub Pages (`.github/workflows/deploy-pages.yml`).

## Installation locale

```bash
npm install
cp .env.example .env
npm run dev
```

## Connexion à Supabase

1. Créez un projet Supabase.
2. Exécutez `supabase/migrations/001_initial_schema.sql` puis `supabase/migrations/002_rls_policies.sql`.
3. (Optionnel — TEST) Exécutez `supabase/seed.sql`.
4. Renseignez uniquement les variables publiques côté frontend dans `.env` :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_MODE=test` (ne jamais inclure `service_role` côté frontend).
5. Déployez les Edge Functions :
   ```bash
   supabase functions deploy confirm-funding
   supabase functions deploy process-payout
   ```

## Déploiement GitHub Pages

1. Activez **Settings → Pages → Source: GitHub Actions** dans votre dépôt GitHub.
2. Ajoutez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans **Secrets and variables → Actions**.
3. Poussez sur `main` pour déclencher `.github/workflows/deploy-pages.yml`.

## Avertissement réglementaire

Cette première version fonctionne exclusivement en **MODE TEST** avec des données de démonstration. Aucun transfert financier réel ne doit être traité avant l'obtention des agréments réglementaires requis aux Bahamas et en Haïti.
