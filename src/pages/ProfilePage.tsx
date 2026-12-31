import React from 'react';
import { LogOut, ShieldCheck, UserCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../config/constants';

export const ProfilePage: React.FC = () => {
  const { currentUser, state, logout } = useApp();
  if (!currentUser) return null;

  const branch = state.branches.find((b) => b.id === currentUser.branchId);
  const perms = ROLE_PERMISSIONS[currentUser.role];

  const permLabels: Array<[keyof typeof perms, string]> = [
    ['canManageAdmins', 'Gestion des administrateurs'],
    ['canManageTechnicalSettings', 'Paramètres techniques globaux'],
    ['canManageExchangeRates', 'Modification des taux de change'],
    ['canManageFees', 'Gestion des frais de transfert'],
    ['canManageBranches', 'Création et gestion des agences'],
    ['canManageAgents', 'Gestion des comptes agents'],
    ['canViewAllBranches', 'Accès consolidé toutes agences'],
    ['canCreateTransfers', 'Création des transferts'],
    ['canConfirmFunding', 'Confirmation de réception des fonds'],
    ['canProcessPayout', 'Validation des retraits'],
    ['canCancelOrSuspend', 'Suspension et annulation traçables'],
    ['canViewAuditLogs', 'Consultation du journal d\'audit'],
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {currentUser.avatarUrl ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.fullName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <UserCircle className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
          <div>
            <h2 className="text-lg font-bold text-[#0B192C]">{currentUser.fullName}</h2>
            <p className="text-xs font-medium text-[#0F766E]">{ROLE_LABELS[currentUser.role]}</p>
            <p className="text-xs text-slate-500 font-numeric mt-0.5">{currentUser.email}</p>
            <p className="text-xs text-slate-500">
              {branch ? `Agence : ${branch.name}` : 'Périmètre global'} · {currentUser.city}, {currentUser.country}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Déconnexion
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#0B192C]">Permissions actives de votre rôle</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {permLabels.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between border-b border-slate-100 py-2">
              <span className="text-slate-700">{label}</span>
              <span className={perms[key] ? 'font-medium text-emerald-700' : 'text-slate-400'}>
                {perms[key] ? 'Autorisé' : 'Restreint'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
