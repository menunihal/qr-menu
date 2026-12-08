import type { ReactNode } from 'react'

const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
type P = { className?: string }

export const ArrowUp = ({ className }: P) => <svg {...base} className={className}><path d="M12 19V5M5 12l7-7 7 7" /></svg>
export const ArrowDown = ({ className }: P) => <svg {...base} className={className}><path d="M12 5v14M19 12l-7 7-7-7" /></svg>
export const Pencil = ({ className }: P) => <svg {...base} className={className}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></svg>
export const Trash = ({ className }: P) => <svg {...base} className={className}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg>
export const Utensils = ({ className }: P) => <svg {...base} className={className}><path d="M4 3v7a3 3 0 003 3v8M7 3v6M10 3v7a3 3 0 01-3 3M17 3c-2 2-2 6 0 8v10" /></svg>

const TONE = { ink: 'text-ink', mute: 'text-mute', danger: 'text-red-700' }

export function IconBtn({ label, onClick, disabled, tone = 'ink', children }: { label: string; onClick: () => void; disabled?: boolean; tone?: 'ink' | 'mute' | 'danger'; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={`w-10 h-10 inline-flex items-center justify-center rounded-lg transition hover:bg-ivory active:scale-90 disabled:opacity-30 ${TONE[tone]}`}>
      {children}
    </button>)
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative w-14 h-8 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50 ${on ? 'bg-olive' : 'bg-line'}`}>
      <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform duration-200 ${on ? 'translate-x-6' : ''}`} />
    </button>)
}
// end
