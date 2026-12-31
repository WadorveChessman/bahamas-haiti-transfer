import React from 'react';

interface BarDatum {
  label: string;
  value: number;
  sublabel?: string;
}

export const VolumeBarChart: React.FC<{
  data: BarDatum[];
  unit: string;
  height?: number;
}> = ({ data, unit, height = 180 }) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full" style={{ minHeight: height }}>
      <div className="flex items-end gap-3 h-[160px] pt-4 pb-1 border-b border-slate-200">
        {data.map((item) => {
          const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
          return (
            <div key={item.label} className="flex-1 flex flex-col items-center justify-end h-full min-w-0 group">
              <span className="mb-1 font-numeric text-[11px] font-medium text-slate-500 opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap">
                {item.value.toLocaleString('fr-FR')} {unit}
              </span>
              <div
                className="w-full max-w-[44px] rounded-t-md bg-[#0B192C] transition-colors group-hover:bg-[#0F766E]"
                style={{ height: `${pct}%` }}
                title={`${item.label} : ${item.value.toLocaleString('fr-FR')} ${unit}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-start gap-3">
        {data.map((item) => (
          <div key={item.label} className="flex-1 text-center min-w-0">
            <p className="truncate text-xs font-medium text-slate-700">{item.label}</p>
            {item.sublabel && (
              <p className="truncate text-[11px] text-slate-400 font-numeric">{item.sublabel}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
