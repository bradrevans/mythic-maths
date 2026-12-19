import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  style,
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-2xl font-extrabold transition-all active:translate-y-[1px] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'text-white border-b-4 active:border-b-2 shadow-sm hover:brightness-105',
    amber:
      'bg-amber-500 hover:bg-amber-600 text-white border-b-4 border-amber-700 active:border-b-2 shadow-sm',
    secondary:
      'bg-white dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-100 border-2 border-amber-200 dark:border-neutral-600 shadow-sm',
    ghost:
      'bg-transparent hover:bg-amber-100/70 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
    danger:
      'bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 shadow-sm',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[48px] px-4 py-2 text-sm',
    md: 'min-h-[48px] px-5 py-2.5 text-base',
    lg: 'min-h-[56px] px-7 py-3.5 text-lg',
  };

  const primaryStyle: React.CSSProperties | undefined =
    variant === 'primary'
      ? {
          backgroundColor: 'var(--accent-500)',
          borderColor: 'var(--accent-700)',
          ...style,
        }
      : style;

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      style={primaryStyle}
      {...rest}
    >
      {children}
    </button>
  );
};
