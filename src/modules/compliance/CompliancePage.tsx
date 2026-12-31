import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { formatDateTime } from '../../utils/formatters';

export const CompliancePage: React.FC = () => {
  const { state, updateComplianceStatus, updateComplaintStatus, addComplaint } = useApp();
  const [tab, setTab] = useState<'aml' | 'audit' | 'complaints'>('aml');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [ref, setRef] = useState('');
  const [subject, setSubject] = useState('');
  const [desc, setDesc] = useState('');

  const handleComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !subject.trim()) return;
    addComplaint({
      customerName,
      phone,
      transferReference: ref || undefined,
      subject,
      description: desc,
    });
    setCustomerName('');
    setPhone('');
    setRef('');
    setSubject('');
    setDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B192C]">Conformité KYC/AML, réclamations &amp; audit</h2>
          <p className="text-xs text-slate-500">
            Le registre d&apos;audit est strictement en ajout seul : aucune écriture ne peut être effacée par un agent ou un administrateur.
          </p>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {(
          [
            ['aml', `Alertes KYC/AML (${state.complianceChecks.length})`],
            ['audit', `Journal d'audit (${state.auditLogs.length})`],
            ['complaints', `Réclamations (${state.complaints.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
              tab === id ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600 hover:text-[#0B192C]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'aml' && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {state.complianceChecks.map((check) => (
            <div key={check.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#0B192C]">{check.checkType.replace(/_/g, ' ')}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className={check.severity === 'ELEVEE' || check.severity === 'CRITIQUE' ? 'text-red-700 font-medium' : 'text-amber-700 font-medium'}>
                    Sévérité {check.severity}
                  </span>
                  {check.transferReference && (
                    <>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-numeric text-slate-600">{check.transferReference}</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-700">{check.summary}</p>
                <p className="font-numeric text-[11px] text-slate-400">
                  Statut : {check.status} · {formatDateTime(check.createdAt)}
                  {check.reviewedBy ? ` · Traité par ${check.reviewedBy}` : ''}
                </p>
              </div>
              {check.status !== 'RESOLUE' && check.status !== 'BLOQUEE' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateComplianceStatus(check.id, 'RESOLUE', 'Vérification manuelle validée')}
                    className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer"
                  >
                    Approuver &amp; libérer
                  </button>
                  <button
                    type="button"
                    onClick={() => updateComplianceStatus(check.id, 'BLOQUEE', 'Maintenu bloqué par la conformité')}
                    className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 cursor-pointer"
                  >
                    Bloquer
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>Registre immuable — protégé par déclencheur PostgreSQL en production</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-medium">Horodatage</th>
                  <th className="py-3 px-4 font-medium">Utilisateur</th>
                  <th className="py-3 px-4 font-medium">Action</th>
                  <th className="py-3 px-4 font-medium">Entité</th>
                  <th className="py-3 px-4 font-medium">Détails</th>
                  <th className="py-3 px-4 font-medium">Résultat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-numeric text-[11px] text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0B192C]">{log.actorName}</p>
                      <p className="text-[11px] text-slate-400">{log.actorRole}</p>
                    </td>
                    <td className="py-3 px-4 font-numeric text-[11px] font-medium text-[#0B192C]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 font-numeric text-[11px] text-slate-600">
                      {log.entityType} / {log.entityId}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">{log.details}</td>
                    <td className="py-3 px-4">
                      <span className={`font-medium ${log.result === 'SUCCES' ? 'text-emerald-700' : 'text-red-700'}`}>
                        {log.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleComplaint} className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-[#0B192C]">Nouvelle réclamation</h3>
            <input type="text" placeholder="Nom du client" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" required />
            <input type="tel" placeholder="Téléphone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" required />
            <input type="text" placeholder="Référence transfert (facultatif)" value={ref} onChange={(e) => setRef(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-numeric" />
            <input type="text" placeholder="Objet" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" required />
            <textarea placeholder="Description détaillée" value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" required />
            <button type="submit" className="w-full rounded-lg bg-[#0F766E] py-2 text-xs font-medium text-white hover:bg-[#0D625C] cursor-pointer">
              Ouvrir le ticket
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {state.complaints.map((cmp) => (
              <div key={cmp.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-numeric text-xs font-semibold text-[#0B192C]">
                    {cmp.ticketCode} {cmp.transferReference ? `· ${cmp.transferReference}` : ''}
                  </p>
                  <p className="text-sm font-medium text-[#0B192C]">{cmp.subject}</p>
                  <p className="text-xs text-slate-600">{cmp.description}</p>
                  <p className="text-[11px] text-slate-400">
                    {cmp.customerName} ({cmp.phone}) · Statut : {cmp.status}
                  </p>
                </div>
                {cmp.status !== 'RESOLUE' && (
                  <button
                    type="button"
                    onClick={() => updateComplaintStatus(cmp.id, 'RESOLUE', 'Réclamation clôturée')}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    Marquer résolue
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
