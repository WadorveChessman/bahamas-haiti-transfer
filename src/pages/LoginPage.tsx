import React, { useState } from 'react';
import { ArrowRightLeft, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { LEAD_DEVELOPER } from '../config/constants';
import { APP_MEDIA } from '../config/media';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const LoginPage: React.FC = () => {
  const { state, loginByEmail, quickDemoLogin, isLockedOut, loginAttemptsLeft } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginByEmail(email, password);
    if (!res.ok) {
      setError(res.message);
    } else {
      setError(null);
    }
  };

  const quickAccounts = [
    {
      id: 'u-superadmin',
      label: 'Super Administrateur',
      name: LEAD_DEVELOPER,
      scope: 'Privilèges techniques globaux',
    },
    {
      id: 'u-admin',
      label: 'Administrateur Propriétaire',
      name: 'Marc-Antoine Delva',
      scope: 'Direction commerciale & trésorerie',
    },
    {
      id: 'u-agent-bs',
      label: 'Agent Bahamas',
      name: 'Samuel Jean-Louis',
      scope: 'Agence Nassau · Envoi & financement',
    },
    {
      id: 'u-agent-ht',
      label: 'Agent Haïti',
      name: 'Régine Charles',
      scope: 'Agence Port-au-Prince · Retraits HTG',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FA] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Visual Editorial Column */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-[#0B192C]">
        <img
          src={APP_MEDIA.loginHero}
          alt="Corridor financier Bahamas Haïti"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B192C] via-[#0B192C]/55 to-[#0B192C]/30" />
        <div className="relative z-10 flex flex-col justify-between p-10 text-white w-full">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 backdrop-blur border border-white/15">
              <ArrowRightLeft className="h-5 w-5 text-teal-300" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight">{state.company.commercialName}</span>
          </div>

          <div className="space-y-4 max-w-md">
            <h1 className="text-3xl font-semibold leading-tight text-balance">
              Transferts sécurisés entre les Bahamas et Haïti.
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Gestion centralisée des envois en BSD, retraits contrôlés en HTG, conformité KYC/AML, trésorerie multi-agences et traçabilité complète des opérations.
            </p>
            <div className="pt-4 border-t border-white/15 text-xs text-slate-300 space-y-1">
              <p>Super Administration &amp; Architecture</p>
              <p className="font-medium text-white">{LEAD_DEVELOPER}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sign-in Column */}
      <div className="lg:col-span-7 flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div className="lg:hidden flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B192C]">
                <ArrowRightLeft className="h-4 w-4 text-teal-400" aria-hidden="true" />
              </div>
              <span className="text-base font-bold text-[#0B192C]">{state.company.commercialName}</span>
            </div>
            <PWAInstallButton compact />
          </div>

          <div>
            <p className="text-xs font-medium text-amber-700">
              Environnement TEST · Données de démonstration
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0B192C]">
              Connexion au portail
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Accès restreint au personnel autorisé. Aucune inscription publique n&apos;est ouverte.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Identifiant professionnel
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ex. nassau@liaison.test"
                disabled={isLockedOut}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B192C] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none disabled:bg-slate-100"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Mot de passe
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isLockedOut}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B192C] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none disabled:bg-slate-100"
                required
              />
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {error}
                {!isLockedOut && loginAttemptsLeft < state.company.maxLoginAttempts && (
                  <span className="block mt-1 font-numeric">
                    Tentatives restantes : {loginAttemptsLeft}
                  </span>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLockedOut}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B192C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Se connecter
            </button>
          </form>

          {/* Controlled Test Mode Role Switcher */}
          <div className="border-t border-slate-200 pt-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <span>Accès rapides par rôle (Mode TEST uniquement)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => quickDemoLogin(acc.id)}
                  className="text-left rounded-lg border border-slate-200 bg-white p-3 transition hover:border-[#0F766E] hover:bg-teal-50/30 cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#0B192C]">{acc.label}</p>
                  <p className="mt-0.5 text-xs text-slate-600 truncate">{acc.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400 truncate">{acc.scope}</p>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            Plateforme en phase TEST — aucun transfert financier réel n&apos;est traité sans agrément réglementaire.
          </p>
        </div>
      </div>
    </div>
  );
};
