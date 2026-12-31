import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatDateTime } from '../utils/formatters';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ open, onClose }) => {
  const { state, currentUser, markNotificationRead, markAllNotificationsRead } = useApp();
  if (!open || !currentUser) return null;

  const visible = state.notifications.filter(
    (n) =>
      n.targetRoles.includes(currentUser.role) &&
      (!n.targetBranchId || currentUser.role !== 'AGENT' || n.targetBranchId === currentUser.branchId)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" role="dialog" aria-modal="true" aria-label="Centre de notifications">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0B192C]">Notifications internes</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-teal-50 whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Tout lire
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer les notifications"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {visible.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucune notification pour le moment.
            </div>
          ) : (
            visible.map((notif) => {
              const isRead = notif.readBy.includes(currentUser.id);
              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => markNotificationRead(notif.id)}
                  className={`w-full text-left px-5 py-4 transition hover:bg-slate-50 cursor-pointer ${
                    isRead ? 'bg-white' : 'bg-teal-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className={`text-sm ${isRead ? 'font-medium text-slate-700' : 'font-semibold text-[#0B192C]'}`}>
                      {notif.title}
                    </p>
                    {!isRead && (
                      <span className="text-[11px] font-medium text-[#0F766E] whitespace-nowrap">
                        Nouveau
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{notif.message}</p>
                  <p className="mt-2 font-numeric text-[11px] text-slate-400">
                    {formatDateTime(notif.createdAt)}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11px] text-slate-500">
          Les canaux SMS, e-mail, WhatsApp Business et push seront branchés en phase production via Supabase Edge Functions.
        </div>
      </div>
    </div>
  );
};
