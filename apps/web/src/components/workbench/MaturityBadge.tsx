import { FlaskConical, ShieldCheck, Sparkles } from 'lucide-react';

export type MaturityLevel = 'production' | 'frontier' | 'mixed';

const META: Record<
  MaturityLevel,
  { label: string; className: string; Icon: typeof ShieldCheck }
> = {
  production: {
    label: '稳态生产规范',
    className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    Icon: ShieldCheck,
  },
  frontier: {
    label: '前沿研究探索',
    className: 'border-violet-500/40 bg-violet-500/10 text-violet-300',
    Icon: FlaskConical,
  },
  mixed: {
    label: '生产规范 + 前沿探索',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    Icon: Sparkles,
  },
};

export function MaturityBadge({ maturity }: { maturity: MaturityLevel }) {
  const { label, className, Icon } = META[maturity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
