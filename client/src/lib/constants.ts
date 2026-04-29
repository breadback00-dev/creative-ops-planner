export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export const DELIVERABLE_TYPES = [
  { value: 'brand_identity',   label: 'Brand Identity' },
  { value: 'campaign',         label: 'Campaign' },
  { value: 'website',          label: 'Website' },
  { value: 'social_content',   label: 'Social Content' },
  { value: 'video_production', label: 'Video Production' },
  { value: 'event',            label: 'Event' },
  { value: 'pitch_deck',       label: 'Pitch Deck' },
  { value: 'other',            label: 'Other' },
] as const;

export const RISK_SEVERITY_COLOURS: Record<string, string> = {
  low:      'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  medium:   'text-amber-400 bg-amber-400/10 border-amber-400/20',
  high:     'text-orange-400 bg-orange-400/10 border-orange-400/20',
  critical: 'text-red-400 bg-red-400/10 border-red-400/20',
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  todo:        'To Do',
  in_progress: 'In Progress',
  done:        'Done',
};
