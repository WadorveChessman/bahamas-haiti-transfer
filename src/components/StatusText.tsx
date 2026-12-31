import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { TransferStatus } from '../types';
import { TRANSFER_STATUS_META } from '../config/constants';

export const StatusText: React.FC<{ status: TransferStatus }> = ({ status }) => {
  const meta = TRANSFER_STATUS_META[status];
  const styles: Record<typeof meta.tone, string> = {
    neutral: 'text-slate-600',
    amber: 'text-amber-700',
    teal: 'text-teal-700',
    emerald: 'text-emerald-700',
    crimson: 'text-red-700',
    navy: 'text-slate-900',
  };

  const Icon =
    status === TransferStatus.PAYE
      ? CheckCircle2
      : status === TransferStatus.DISPONIBLE_AU_RETRAIT || status === TransferStatus.FINANCE
        ? CheckCircle2
        : status === TransferStatus.ANNULE || status === TransferStatus.SUSPENDU
          ? XCircle
          : status === TransferStatus.EN_VERIFICATION
            ? ShieldAlert
            : status === TransferStatus.BROUILLON
              ? FileEdit
              : status === TransferStatus.EN_ATTENTE_DE_FINANCEMENT
                ? Clock
                : AlertTriangle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${styles[meta.tone]}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {meta.label}
    </span>
  );
};
