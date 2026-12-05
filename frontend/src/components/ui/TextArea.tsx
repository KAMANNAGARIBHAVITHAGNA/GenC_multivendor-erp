import { TextareaHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/utils/cn';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const textId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textId}
            className="block text-xs font-semibold text-stone-700 uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textId}
          className={cn(
            'block w-full rounded-xl border text-sm transition-all duration-150 bg-white text-stone-900 placeholder:text-stone-400 p-3.5 focus:outline-none focus:ring-2 disabled:bg-stone-50 disabled:text-stone-400 disabled:cursor-not-allowed resize-y min-h-[90px]',
            error
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 text-rose-900'
              : 'border-stone-200 hover:border-stone-300 focus:border-indigo-500 focus:ring-indigo-500/20',
            className,
          )}
          {...props}
        />
        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
        {helperText && !error && (
          <p className="text-xs text-stone-500">{helperText}</p>
        )}
      </div>
    );
  },
);

TextArea.displayName = 'TextArea';
