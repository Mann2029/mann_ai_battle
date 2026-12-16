import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
  icon?: ReactNode;
  fullWidth?: boolean;
}

export function Button({ variant = 'primary', children, icon, fullWidth = false, className = '', ...props }: ButtonProps) {
  return (
    <button className={`button button--${variant}${fullWidth ? ' button--full' : ''} ${className}`.trim()} {...props}>
      {icon && <span className="button__icon" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}
