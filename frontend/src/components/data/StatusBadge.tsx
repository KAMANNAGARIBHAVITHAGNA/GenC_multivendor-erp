import React from 'react';
import { STATUS_COLORS } from '@/utils/constants';
import { cn } from '@/utils/cn';

interface StatusBadgeProps {
  status: string | undefined | null;
  className?: string;
  dot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status = 'ACTIVE',
  className,
  dot = true,
}) => {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const config = STATUS_COLORS[normalized] || {
    bg: 'bg-stone-100 text-stone-700 border-stone-200',
    text: 'text-stone-700',
    border: 'border-stone-200',
    dot: 'bg-stone-400',
  };

  const readableLabel = normalized
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border select-none',
        config.bg,
        className,
      )}
    >
      {dot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', config.dot)}
        />
      )}
      {readableLabel}
    </span>
  );
};
