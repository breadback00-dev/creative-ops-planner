interface Props {
  score: number;
}

function getColour(score: number) {
  if (score >= 75) return { bar: 'bg-green-500', text: 'text-green-400', label: 'Strong brief' };
  if (score >= 50) return { bar: 'bg-amber-500', text: 'text-amber-400', label: 'Good brief' };
  return { bar: 'bg-red-500', text: 'text-red-400', label: 'Weak brief' };
}

export function BriefQualityScore({ score }: Props) {
  const { bar, text, label } = getColour(score);
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-1.5 bg-surface-3 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${bar}`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-xs font-medium whitespace-nowrap ${text}`}>
        {score}/100 — {label}
      </span>
    </div>
  );
}
