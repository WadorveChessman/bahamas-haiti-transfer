import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRightLeft,
  BarChart3,
  Bell,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AppPage, UserRole } from '../types';
import { ROLE_LABELS } from '../config/constants';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { NotificationPanel } from '../components/NotificationPanel';
import { formatRate } from '../utils/formatters';

interface NavItem {
  id: AppPage;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', shortLabel: 'Accueil', icon: LayoutDashboard, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
  { id: 'transfers', label: 'Transferts', shortLabel: 'Transferts', icon: ArrowRightLeft, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
  { id: 'payout', label: 'Retraits Haïti', shortLabel: 'Retraits', icon: ArrowDownLeft, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
  { id: 'customers', label: 'Clients', shortLabel: 'Clients', icon: Users, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
  { id: 'agencies', label: 'Agences & Carte', shortLabel: 'Agences', icon: Building2, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
  { id: 'agents', label: 'Agents', shortLabel: 'Agents', icon: UserCheck, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { id: 'finance', label: 'Finance & Caisse', shortLabel: 'Finance', icon: Wallet, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
  { id: 'reports', label: 'Rapports', shortLabel: 'Rapports', icon: BarChart3, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { id: 'compliance', label: 'Conformité & Audit', shortLabel: 'Audit', icon: ShieldCheck, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { id: 'settings', label: 'Paramètres', shortLabel: 'Paramètres', icon: Settings, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { id: 'profile', label: 'Mon profil', shortLabel: 'Profil', icon: UserCircle, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AGENT] },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    currentUser,
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    logout,
    currentExchangeRate,
    environment,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNav = useMemo(
    () => (currentUser ? NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role)) : []),
    [currentUser]
  );

  const mobileTabs = useMemo(() => {
    const primaryIds: AppPage[] = ['dashboard', 'transfers', 'payout', 'customers'];
    return visibleNav.filter((i) => primaryIds.includes(i.id));
  }, [visibleNav]);

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return state.notifications.filter(
      (n) =>
        n.targetRoles.includes(currentUser.role) &&
        (!n.targetBranchId || currentUser.role !== 'AGENT' || n.targetBranchId === currentUser.branchId) &&
        !n.readBy.includes(currentUser.id)
    ).length;
  }, [state.notifications, currentUser]);

  const currentPageTitle = NAV_ITEMS.find((n) => n.id === activePage)?.label ?? 'Tableau de bord';

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      setActivePage('transfers');
    }
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0B192C] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[252px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white z-30 no-print">
        <div className="flex h-14 items-center px-5 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className="text-base font-bold tracking-tight text-[#0B192C] whitespace-nowrap cursor-pointer"
          >
            {state.company.commercialName}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0B192C] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B192C]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="text-xs text-slate-500">
            <p className="font-medium text-slate-700 truncate">{currentUser.fullName}</p>
            <p className="truncate">{ROLE_LABELS[currentUser.role]}</p>
            <p className="mt-1 font-numeric text-[11px] text-slate-500">
              {formatRate(currentExchangeRate.rate)}
            </p>
          </div>
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[252px]">
        {/* Top Bar — Slim height (52px mobile, 56px desktop) respecting 15% sticky cap */}
        <header className="sticky top-0 z-20 flex h-[52px] lg:h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 lg:px-8 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-sm font-bold text-[#0B192C] whitespace-nowrap">
              {state.company.commercialName}
            </span>
            <h1 className="hidden lg:block text-sm font-semibold text-[#0B192C] whitespace-nowrap truncate">
              {currentPageTitle}
            </h1>
            <span className="hidden sm:inline-block text-xs text-slate-400" aria-hidden="true">·</span>
            <span className="hidden sm:inline-block text-xs font-medium text-amber-700 whitespace-nowrap">
              Mode {environment}
            </span>
          </div>

          <form onSubmit={handleGlobalSearchSubmit} className="hidden md:flex flex-1 max-w-md items-center relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Référence, code, expéditeur, bénéficiaire..."
              aria-label="Recherche globale des transferts"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-[#0B192C] placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={`Ouvrir les notifications (${unreadCount} non lues)`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B192C] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 font-numeric text-[10px] font-semibold leading-none text-[#0F766E]">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActivePage('profile')}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
            >
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <UserCircle className="h-5 w-5 text-slate-500" aria-hidden="true" />
              )}
              <span className="max-w-[130px] truncate">{currentUser.fullName}</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (64px height -> total mobile sticky = 116px < 15% of 844px) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 pb-safe border-t border-slate-200 bg-white/95 backdrop-blur grid grid-cols-5 items-center no-print"
        aria-label="Navigation mobile"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium whitespace-nowrap cursor-pointer ${
                active ? 'text-[#0F766E]' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5 mb-0.5" aria-hidden={true} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Ouvrir le menu complet"
          className="flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium text-slate-500 cursor-pointer"
        >
          <Menu className="h-5 w-5 mb-0.5" aria-hidden="true" />
          <span>Plus</span>
        </button>
      </nav>

      {/* Mobile Full Menu Sheet */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/50" role="dialog" aria-modal="true" aria-label="Menu navigation">
          <div className="rounded-t-2xl bg-white max-h-[82vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-[#0B192C]">{currentUser.fullName}</p>
                <p className="text-xs text-slate-500">{ROLE_LABELS[currentUser.role]}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-3 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium cursor-pointer ${
                      active ? 'bg-[#0B192C] text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <div className="pt-3 px-2 space-y-2 border-t border-slate-100 mt-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Déconnexion
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
};
