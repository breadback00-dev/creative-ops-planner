import { type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../../lib/utils';

/**
 * A styled button that renders as a React Router <Link>.
 * Use this instead of <Button as={Link}> — Button is always a <button> element.
 * LinkButton provides correct semantics, keyboard nav, and right-click → open in new tab.
 */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size    = 'sm' | 'md' | 'lg';

interface LinkButtonProps extends Omit<LinkProps, 'children'> {
  variant?:  Variant;
  size?:     Size;
  leftIcon?: ReactNode;
  children:  ReactNode;
  className?: string;
}

const variants: Record<Variant, string> = {
  primary:   'bg-brand-600 hover:bg-brand-500 text-white border-brand-500',
  secondary: 'bg-surface-3 hover:bg-surface-4 text-white border-surface-4',
  ghost:     'bg-transparent hover:bg-surface-2 text-zinc-300 border-transparent',
  danger:    'bg-red-600/20 hover:bg-red-600/30 text-red-400 border-red-500/30',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-md gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2',
};

export function LinkButton({
  variant = 'primary',
  size = 'md',
  leftIcon,
  children,
  className,
  ...linkProps
}: LinkButtonProps) {
  return (
    <Link
      {...linkProps}
      className={cn(
        'inline-flex items-center justify-center font-medium border transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {leftIcon}
      {children}
    </Link>
  );
}
