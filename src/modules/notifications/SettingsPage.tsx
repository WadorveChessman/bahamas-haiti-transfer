import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { hasPermission } from '../../utils/transferMath';
import { LEAD_DEVELOPER } from '../../config/constants';
import { PWAInstallButton } from '../../components/PWAInstallButton';

export const SettingsPage: React.FC = () => {
  const { state, currentUser, updateCompanySettings, supabaseReady, environment } = useApp();
  const isSuperAdmin = currentUser ? hasPermission(currentUser.role, 'canManageTechnicalSettings') : false;

  const [commercialName, setCommercialName] = useState(state.company.commercialName);
  const [supportBS, setSupportBS] = useState(state.company.supportPhoneBS);
  const [supportHT, setSupportHT] = useState(state.company.supportPhoneHT);
  const [limitBSD, setLimitBSD] = useState(String(state.company.defaultTransferLimitBSD));
  const [amlBSD, setAmlBSD] = useState(String(state.company.amlAlertThresholdBSD));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings({
      commercialName: commercialName.trim() || state.company.commercialName,
      supportPhoneBS: supportBS.trim(),
      supportPhoneHT: supportHT.trim(),
      defaultTransferLimitBSD: Number(limitBSD) || 2500,
      amlAlertThresholdBSD: Number(amlBSD) || 1500,
    });
  };

  return (
    <div className="space-y-7 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#0B192C]">Paramètres de la plateforme</h2>
        <p className="text-xs text-slate-500">
          Les paramètres techniques et de sécurité globale sont exclusivement réservés au Super Administrateur.
        </p>
      </div>

      {/* Super Admin Identity Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B192C] text-white shrink-0">
            <ShieldCheck className="h-5 w-5 text-teal-400" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Développeur principal &amp; Super Administrateur protégé</p>
            <p className="text-base font-semibold text-[#0B192C]">{LEAD_DEVELOPER}</p>
            <p className="text-xs text-slate-500 font-numeric mt-0.5">
              Version {state.company.appVersion} · Environnement : {environment} · Supabase : {supabaseReady ? 'Connecté' : 'Mode TEST local'}
            </p>
          </div>
        </div>
        <PWAInstallButton compact />
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSave} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#0B192C]">Identité commerciale &amp; limites</h3>
          {!isSuperAdmin && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Lecture seule
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="set-name" className="block text-xs font-medium text-slate-700 mb-1">Nom commercial</label>
            <input
              id="set-name"
              type="text"
              value={commercialName}
              onChange={(e) => setCommercialName(e.target.value)}
              disabled={!isSuperAdmin}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="set-bs" className="block text-xs font-medium text-slate-700 mb-1">Support Bahamas</label>
            <input
              id="set-bs"
              type="text"
              value={supportBS}
              onChange={(e) => setSupportBS(e.target.value)}
              disabled={!isSuperAdmin}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="set-ht" className="block text-xs font-medium text-slate-700 mb-1">Support Haïti</label>
            <input
              id="set-ht"
              type="text"
              value={supportHT}
              onChange={(e) => setSupportHT(e.target.value)}
              disabled={!isSuperAdmin}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="set-lim" className="block text-xs font-medium text-slate-700 mb-1">Plafond transfert unitaire (BSD)</label>
            <input
              id="set-lim"
              type="number"
              value={limitBSD}
              onChange={(e) => setLimitBSD(e.target.value)}
              disabled={!isSuperAdmin}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="set-aml" className="block text-xs font-medium text-slate-700 mb-1">Seuil d&apos;alerte AML (BSD)</label>
            <input
              id="set-aml"
              type="number"
              value={amlBSD}
              onChange={(e) => setAmlBSD(e.target.value)}
              disabled={!isSuperAdmin}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-numeric disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
        </div>

        {isSuperAdmin && (
          <div className="pt-2">
            <button type="submit" className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer">
              Sauvegarder la configuration
            </button>
          </div>
        )}
      </form>

      {/* Architecture Readiness */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-xs text-slate-600">
        <h3 className="text-sm font-semibold text-[#0B192C]">Sécurité &amp; déploiement</h3>
        <ul className="space-y-1.5 list-disc list-inside">
          <li>Schéma SQL PostgreSQL (23 tables), RLS stricte et Edge Functions prêts dans le dossier <code className="font-numeric">supabase/</code>.</li>
          <li>Aucune clé secrète ou clé <code className="font-numeric">service_role</code> n&apos;est incluse dans le code frontend.</li>
          <li>Workflow GitHub Pages configuré pour publier uniquement le frontend statique.</li>
          <li>Les circuits de paiement réels, SMS, e-mail et WhatsApp Business restent désactivés jusqu&apos;à l&apos;obtention des agréments réglementaires.</li>
        </ul>
      </div>
    </div>
  );
};
