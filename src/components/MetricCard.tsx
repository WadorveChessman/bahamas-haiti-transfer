import React from 'react';

interface MetricCardProps {
  label: string;
  value: string;
  detail?: string;
  accent?: 'default' | 'teal' | 'amber' | 'crimson';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  detail,
  accent = 'default',
}) => {
  const valueTone =
    accent === 'teal'
      ? 'text-[#0F766E]'
      : accent === 'amber'
        ? 'text-amber-700'
        : accent === 'crimson'
          ? 'text-red-700'
          : 'text-[#0B192C]';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 min-w-0">
      <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">{label}</p>
      <p className={`mt-1.5 sm:mt-2 font-numeric text-lg sm:text-2xl font-semibold tracking-tight truncate ${valueTone}`}>
        {value}
      </p>
      {detail && (
        <p className="mt-1 text-[11px] sm:text-xs text-slate-500 line-clamp-2">{detail}</p>
      )}
    </div>
  );
};
