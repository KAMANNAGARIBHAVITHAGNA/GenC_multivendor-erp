import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  variant?: 'default' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  className,
}) => {
  const variantStyles = {
    default: {
      iconBg: 'bg-stone-100 text-stone-700',
      borderAccent: 'border-stone-200/80',
    },
    indigo: {
      iconBg: 'bg-indigo-50 text-indigo-600',
      borderAccent: 'border-indigo-100',
    },
    emerald: {
      iconBg: 'bg-emerald-50 text-emerald-600',
      borderAccent: 'border-emerald-100',
    },
    amber: {
      iconBg: 'bg-amber-50 text-amber-600',
      borderAccent: 'border-amber-100',
    },
    rose: {
      iconBg: 'bg-rose-50 text-rose-600',
      borderAccent: 'border-rose-100',
    },
    sky: {
      iconBg: 'bg-sky-50 text-sky-600',
      borderAccent: 'border-sky-100',
    },
  };

  const style = variantStyles[variant];

  return (
    <div
      className={cn(
        'relative bg-white rounded-2xl p-5 border shadow-card hover:shadow-card-hover transition-all duration-200 group flex flex-col justify-between',
        style.borderAccent,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
            {title}
          </p>
          <h3 className="text-2xl font-bold text-stone-900 tracking-tight">
            {value}
          </h3>
        </div>

        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 duration-200',
            style.iconBg,
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100/80 text-xs">
        {subtitle && (
          <span className="text-stone-600 text-xs truncate">
            {subtitle}
          </span>
        )}

        {trend && (
          <span
            className={cn(
              'inline-flex items-center font-medium px-2 py-0.5 rounded-md text-[11px] ml-auto',
              trend.isPositive
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700',
            )}
          >
            {trend.value}
          </span>
        )}
      </div>
    </div>
  );
};
