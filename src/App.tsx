import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { UserRole } from './types';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { AppShell } from './layouts/AppShell';
import { SuperAdminDashboard } from './dashboards/superadmin/SuperAdminDashboard';
import { AdminDashboard } from './dashboards/admin/AdminDashboard';
import { AgentDashboard } from './dashboards/agent/AgentDashboard';
import { TransfersPage } from './modules/transfers/TransfersPage';
import { PayoutPage } from './modules/transfers/PayoutPage';
import { CustomersPage } from './modules/customers/CustomersPage';
import { AgenciesPage } from './modules/agencies/AgenciesPage';
import { AgentsPage } from './modules/agents/AgentsPage';
import { FinancePage } from './modules/finance/FinancePage';
import { ReportsPage } from './modules/reports/ReportsPage';
import { CompliancePage } from './modules/compliance/CompliancePage';
import { SettingsPage } from './modules/notifications/SettingsPage';
import { ReceiptModal } from './components/ReceiptModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ToastHost } from './components/ToastHost';

const WorkspaceRouter: React.FC = () => {
  const { currentUser, activePage } = useApp();

  if (!currentUser) {
    return (
      <>
        <LoginPage />
        <OfflineIndicator />
        <ToastHost />
      </>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        if (currentUser.role === UserRole.SUPER_ADMIN) return <SuperAdminDashboard />;
        if (currentUser.role === UserRole.ADMIN) return <AdminDashboard />;
        return <AgentDashboard />;
      case 'transfers':
        return <TransfersPage />;
      case 'payout':
        return <PayoutPage />;
      case 'customers':
        return <CustomersPage />;
      case 'agencies':
        return <AgenciesPage />;
      case 'agents':
        return currentUser.role === UserRole.AGENT ? <AgentDashboard /> : <AgentsPage />;
      case 'finance':
        return <FinancePage />;
      case 'reports':
        return currentUser.role === UserRole.AGENT ? <AgentDashboard /> : <ReportsPage />;
      case 'compliance':
        return currentUser.role === UserRole.AGENT ? <AgentDashboard /> : <CompliancePage />;
      case 'settings':
        return currentUser.role === UserRole.AGENT ? <AgentDashboard /> : <SettingsPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <SuperAdminDashboard />;
    }
  };

  return (
    <AppShell>
      {renderPage()}
      <ReceiptModal />
      <OfflineIndicator />
      <ToastHost />
    </AppShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <WorkspaceRouter />
    </AppProvider>
  );
}
