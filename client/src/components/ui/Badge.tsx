import { cn } from '../../lib/utils';

type Colour = 'brand' | 'green' | 'amber' | 'orange' | 'red' | 'zinc';

interface BadgeProps {
  children: React.ReactNode;
  colour?:  Colour;
  className?: string;
}

const colours: Record<Colour, string> = {
  brand:  'text-brand-400 bg-brand-400/10 border-brand-400/20',
  green:  'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  amber:  'text-amber-400 bg-amber-400/10 border-amber-400/20',
  orange: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
  red:    'text-red-400 bg-red-400/10 border-red-400/20',
  zinc:   'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
};

export function Badge({ children, colour = 'zinc', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border',
        colours[colour],
        className,
      )}
    >
      {children}
    </span>
  );
}
