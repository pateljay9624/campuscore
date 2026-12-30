import React, { useState } from 'react';
import { Check, Eye, EyeOff, AlertTriangle, X } from 'lucide-react';
import { evaluatePasswordStrength } from '../utils/campusLogic';

export type PasswordAccent = 'indigo' | 'teal' | 'slate';

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  size?: 'sm' | 'md' | 'lg';
  accent?: PasswordAccent;
  showStrength?: boolean;
  matchWith?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

const ACCENT_RING: Record<PasswordAccent, string> = {
  indigo: 'focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20',
  teal: 'focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:focus:border-teal-400 dark:focus:ring-teal-400/20',
  slate: 'focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20',
};

const HEIGHT_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 rounded-md text-xs pl-2.5 pr-9',
  md: 'h-10 rounded-xl text-sm pl-3 pr-10',
  lg: 'h-11 rounded-xl text-sm pl-3.5 pr-11',
};

const STRENGTH_BAR_COLORS: Record<number, string> = {
  1: 'bg-rose-500',
  2: 'bg-amber-500',
  3: 'bg-teal-500',
  4: 'bg-emerald-500',
};

const STRENGTH_TEXT_COLORS: Record<number, string> = {
  1: 'text-rose-600 dark:text-rose-400',
  2: 'text-amber-600 dark:text-amber-400',
  3: 'text-teal-700 dark:text-teal-300',
  4: 'text-emerald-700 dark:text-emerald-400',
};

export const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  size = 'md',
  accent = 'indigo',
  showStrength = false,
  matchWith,
  disabled = false,
  className = '',
  ariaLabel,
}) => {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [toggleTick, setToggleTick] = useState(0);

  const strength = showStrength ? evaluatePasswordStrength(value) : null;
  const showMatch = typeof matchWith === 'string' && value.length > 0;
  const isMatch = showMatch && value === matchWith;

  const handleKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLock(e.getModifierState('CapsLock'));
    }
  };

  const handleToggle = () => {
    setVisible((v) => !v);
    setToggleTick((t) => t + 1);
  };

  return (
    <div className="space-y-1.5">
      <div className="relative group">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyState}
          onKeyUp={handleKeyState}
          onBlur={() => setCapsLock(false)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-label={ariaLabel}
          className={`w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 outline-none transition-all duration-200 ${HEIGHT_CLASS[size]} ${ACCENT_RING[accent]} ${disabled ? 'opacity-60 cursor-not-allowed' : ''} ${className}`}
        />
        <button
          type="button"
          onClick={handleToggle}
          disabled={disabled}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          title={visible ? 'Hide password' : 'Show password'}
          className={`absolute top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer ${
            size === 'sm' ? 'right-1 h-6 w-6' : 'right-1.5 h-8 w-8'
          }`}
        >
          <span key={toggleTick} className="inline-flex items-center justify-center animate-eye-pop">
            {visible ? (
              <EyeOff className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            ) : (
              <Eye className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            )}
          </span>
        </button>
      </div>

      {capsLock && (
        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 animate-fade-in">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>Caps Lock is on</span>
        </p>
      )}

      {showStrength && strength && value.length > 0 && (
        <div className="space-y-1 animate-fade-in" aria-live="polite">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4].map((level) => (
              <span
                key={level}
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                  strength.score >= level
                    ? STRENGTH_BAR_COLORS[strength.score]
                    : 'bg-slate-200 dark:bg-slate-700/80'
                }`}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px]">
            <span className={`font-semibold ${STRENGTH_TEXT_COLORS[strength.score]}`}>
              {strength.label} password
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {!strength.checks.minLength
                ? 'Min 6 characters'
                : !strength.checks.hasNumber
                  ? 'Add a number'
                  : !strength.checks.hasCaseMix
                    ? 'Mix upper & lower'
                    : !strength.checks.hasSymbol
                      ? 'Add a symbol (!@#)'
                      : 'Ready to use'}
            </span>
          </div>
        </div>
      )}

      {showMatch && (
        <p
          aria-live="polite"
          className={`inline-flex items-center gap-1 text-[11px] font-medium animate-fade-in ${
            isMatch
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {isMatch ? (
            <>
              <Check className="h-3 w-3 shrink-0" />
              <span>Passwords match</span>
            </>
          ) : (
            <>
              <X className="h-3 w-3 shrink-0" />
              <span>Passwords do not match</span>
            </>
          )}
        </p>
      )}
    </div>
  );
};
