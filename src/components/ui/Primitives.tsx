import React, { useState } from 'react';
import { Heart, X } from 'lucide-react';
import { cn } from '../../lib/utils.ts';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'gold' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ className, variant = 'primary', size = 'md', ...props }) => {
  const variants = {
    primary:
      'bg-[#381B45] text-[#FFF9F7] hover:bg-[#4F2960] dark:bg-[#FF647C] dark:text-white dark:hover:bg-[#E84F68]',
    secondary:
      'bg-[#FF647C] text-white hover:bg-[#E84F68]',
    gold:
      'bg-[#E9B96E] text-[#24102E] hover:bg-[#dfa855]',
    outline:
      'border border-[#381B45]/20 bg-transparent text-[#381B45] hover:bg-[#381B45]/5 dark:border-white/20 dark:text-[#F8EFFB] dark:hover:bg-white/10',
    ghost:
      'bg-transparent text-[#4A3654] hover:bg-[#381B45]/6 dark:text-[#D5C3DE] dark:hover:bg-white/10',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700',
  };

  const sizes = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF647C] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
    />
  );
};

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    {...props}
    className={cn(
      'rounded-3xl bg-white p-5 border border-[#381B45]/8 dark:bg-[#1F1029] dark:border-white/10',
      className
    )}
  />
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => (
  <input
    {...props}
    className={cn(
      'w-full min-h-[44px] rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-4 py-2.5 text-sm text-[#23102B] placeholder:text-[#7E678A] focus:border-[#381B45] focus:outline-none focus:ring-2 focus:ring-[#FF647C]/30 dark:border-white/15 dark:bg-[#14091B] dark:text-[#F8EFFB] dark:placeholder:text-[#9A84A8] dark:focus:border-[#E9B96E]',
      className
    )}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...props }) => (
  <textarea
    {...props}
    className={cn(
      'w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-4 py-3 text-sm text-[#23102B] placeholder:text-[#7E678A] focus:border-[#381B45] focus:outline-none focus:ring-2 focus:ring-[#FF647C]/30 dark:border-white/15 dark:bg-[#14091B] dark:text-[#F8EFFB] dark:placeholder:text-[#9A84A8]',
      className
    )}
  />
);

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, description, disabled }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="min-w-0">
      <p className="text-sm font-medium text-[#23102B] dark:text-[#F8EFFB]">{label}</p>
      {description && <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">{description}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF647C] cursor-pointer',
        checked ? 'bg-[#FF647C]' : 'bg-[#381B45]/20 dark:bg-white/20',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1'
        )}
      />
    </button>
  </div>
);

export const SafeImage: React.FC<{
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className, fallbackLabel }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-[#381B45] via-[#4F2960] to-[#24102E] text-[#FFF9F7]',
          className
        )}
        aria-label={alt}
      >
        <Heart className="h-7 w-7 text-[#E9B96E]/80" />
        {fallbackLabel && <span className="mt-2 text-xs font-medium tracking-wide opacity-90">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
};

export const CompatibilityRing: React.FC<{
  score: number;
  size?: number;
  label?: string;
}> = ({ score, size = 64, label }) => {
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.min(100, Math.max(0, score)) / 100) * circ;

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={stroke}
            fill="none"
            className="text-[#381B45]/15 dark:text-white/15"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#FF647C"
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute font-display text-sm font-bold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
          {score}%
        </span>
      </div>
      {label && <span className="mt-1 text-[11px] text-[#6B5478] dark:text-[#B59EC2]">{label}</span>}
    </div>
  );
};

export const SheetModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FFF9F7] p-6 shadow-2xl dark:bg-[#1F1029] sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#381B45]/20 dark:bg-white/20 sm:hidden" />
        <div className="flex items-center justify-between gap-4 border-b border-[#381B45]/10 pb-3 dark:border-white/10">
          <h3 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#4A3654] hover:bg-black/5 dark:text-[#D5C3DE] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};
