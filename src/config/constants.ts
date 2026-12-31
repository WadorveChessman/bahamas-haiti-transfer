import { RolePermissionSet, TransferStatus, UserRole } from '../types';

export const APP_MEDIA = {
  loginHero: '/src/assets/images/login_corridor_hero_1798748429294.jpg',
  superAdminAvatar: '/src/assets/images/avatar_superadmin_1798748429500.jpg',
};

export const LEAD_DEVELOPER = 'ING. Worvensky-Wadson PIERRE';

export const HAITI_DEPARTMENTS: Record<string, string[]> = {
  'Ouest': ['Port-au-Prince', 'Pétion-Ville', 'Delmas', 'Carrefour', 'Croix-des-Bouquets', 'Tabarre', 'Léogâne', 'Kenscoff'],
  'Nord': ['Cap-Haïtien', 'Milot', 'Limbé', 'Quartier-Morin', 'Plaine-du-Nord', 'Acul-du-Nord'],
  'Sud': ['Les Cayes', 'Port-Salut', 'Aquin', 'Saint-Louis-du-Sud', 'Torbeck', 'Camp-Perrin'],
  'Artibonite': ['Gonaïves', 'Saint-Marc', 'Dessalines', 'Verrettes', 'Petite-Rivière-de-l\'Artibonite', 'Gros-Morne'],
  'Sud-Est': ['Jacmel', 'Marigot', 'Bainet', 'Cayes-Jacmel', 'Belle-Anse'],
  'Grand\'Anse': ['Jérémie', 'Dame-Marie', 'Anse-d\'Hainault', 'Corail', 'Pestel'],
  'Nord-Ouest': ['Port-de-Paix', 'Saint-Louis-du-Nord', 'Môle-Saint-Nicolas', 'Jean-Rabel'],
  'Nord-Est': ['Fort-Liberté', 'Ouanaminthe', 'Trou-du-Nord', 'Ferrier'],
  'Centre': ['Hinche', 'Mirebalais', 'Lascahobas', 'Saut-d\'Eau', 'Belladère'],
  'Nippes': ['Miragoâne', 'Petit-Goâve', 'Anse-à-Veau', 'Baradères'],
};

export const BAHAMAS_CITIES = [
  'Nassau (New Providence)',
  'Freeport (Grand Bahama)',
  'Marsh Harbour (Abaco)',
  'Eleuthera',
  'Exuma',
  'Andros',
];

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Administrateur',
  [UserRole.ADMIN]: 'Administrateur Propriétaire',
  [UserRole.AGENT]: 'Agent Opérationnel',
};

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissionSet> = {
  [UserRole.SUPER_ADMIN]: {
    canManageAdmins: true,
    canManageTechnicalSettings: true,
    canManageExchangeRates: true,
    canManageFees: true,
    canManageBranches: true,
    canManageAgents: true,
    canViewAllBranches: true,
    canCreateTransfers: true,
    canConfirmFunding: true,
    canProcessPayout: true,
    canCancelOrSuspend: true,
    canApproveRefunds: true,
    canManageCompliance: true,
    canExportReports: true,
    canViewAuditLogs: true,
  },
  [UserRole.ADMIN]: {
    canManageAdmins: false,
    canManageTechnicalSettings: false,
    canManageExchangeRates: true,
    canManageFees: true,
    canManageBranches: true,
    canManageAgents: true,
    canViewAllBranches: true,
    canCreateTransfers: true,
    canConfirmFunding: true,
    canProcessPayout: true,
    canCancelOrSuspend: true,
    canApproveRefunds: true,
    canManageCompliance: true,
    canExportReports: true,
    canViewAuditLogs: true,
  },
  [UserRole.AGENT]: {
    canManageAdmins: false,
    canManageTechnicalSettings: false,
    canManageExchangeRates: false,
    canManageFees: false,
    canManageBranches: false,
    canManageAgents: false,
    canViewAllBranches: false,
    canCreateTransfers: true,
    canConfirmFunding: true,
    canProcessPayout: true,
    canCancelOrSuspend: false,
    canApproveRefunds: false,
    canManageCompliance: false,
    canExportReports: false,
    canViewAuditLogs: false,
  },
};

export const TRANSFER_STATUS_META: Record<
  TransferStatus,
  { label: string; tone: 'neutral' | 'amber' | 'teal' | 'emerald' | 'crimson' | 'navy' }
> = {
  [TransferStatus.BROUILLON]: { label: 'Brouillon', tone: 'neutral' },
  [TransferStatus.EN_ATTENTE_DE_FINANCEMENT]: { label: 'Attente financement', tone: 'amber' },
  [TransferStatus.FINANCE]: { label: 'Financé', tone: 'navy' },
  [TransferStatus.EN_COURS_DE_TRAITEMENT]: { label: 'En traitement', tone: 'navy' },
  [TransferStatus.DISPONIBLE_AU_RETRAIT]: { label: 'Disponible au retrait', tone: 'teal' },
  [TransferStatus.PAYE]: { label: 'Payé', tone: 'emerald' },
  [TransferStatus.ANNULE]: { label: 'Annulé', tone: 'crimson' },
  [TransferStatus.SUSPENDU]: { label: 'Suspendu', tone: 'crimson' },
  [TransferStatus.EN_VERIFICATION]: { label: 'En vérification', tone: 'amber' },
  [TransferStatus.REMBOURSEMENT_EN_COURS]: { label: 'Remboursement en cours', tone: 'amber' },
  [TransferStatus.REMBOURSE]: { label: 'Remboursé', tone: 'neutral' },
};

export const ID_DOCUMENT_LABELS: Record<string, string> = {
  PASSEPORT: 'Passeport',
  CIN_HT: 'Carte d\'Identification Nationale (CIN)',
  PERMIS_CONDUIRE: 'Permis de conduire',
  CARTE_RESIDENT: 'Carte de résident / Permis de travail',
};
