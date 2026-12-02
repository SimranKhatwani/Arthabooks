import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export default function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendDirection = 'up',
  icon: Icon,
  accentColor = 'blue',
  onClick,
}) {
  const iconColors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`bg-white border border-slate-200 rounded-xl p-4 transition-colors ${
        onClick ? 'cursor-pointer hover:border-blue-300 hover:bg-slate-50/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 font-mono-num tabular-nums truncate">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`p-2 rounded-lg border shrink-0 ${iconColors[accentColor] || iconColors.blue}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      {(trend || subtitle) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          {trend ? (
            <span
              className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${
                trendDirection === 'down' ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {trendDirection === 'down' ? (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5" />
              )}
              {trend}
            </span>
          ) : (
            <span />
          )}
          {subtitle && <span className="text-slate-500 truncate">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
