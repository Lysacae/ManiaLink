import clsx from 'clsx'
import { Logo } from './Logo'

export type PageId = 'download' | 'queue' | 'history' | 'settings'

const items: { id: PageId; label: string }[] = [
  { id: 'download', label: 'Télécharger' },
  { id: 'queue', label: 'File' },
  { id: 'history', label: 'Historique' },
  { id: 'settings', label: 'Paramètres' }
]

export function Nav({
  page,
  onChange,
  queueCount
}: {
  page: PageId
  onChange: (p: PageId) => void
  queueCount: number
}) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-ink-line bg-[#2a2c31] px-3">
      <div className="mr-3 flex items-center gap-2 pr-2">
        <Logo size={20} />
        <span className="text-sm font-semibold tracking-tight text-white">ManiaLink</span>
      </div>
      <nav className="flex min-w-0 flex-1 items-center gap-0.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={clsx(
              'flex items-center gap-2 px-3 py-1.5 text-sm transition',
              page === item.id
                ? 'bg-accent/15 text-accent'
                : 'text-mist-bright hover:bg-white/5'
            )}
          >
            {item.label}
            {item.id === 'queue' && queueCount > 0 && (
              <span className="bg-accent px-1.5 py-0.5 text-[11px] font-medium text-[#071225]">
                {queueCount}
              </span>
            )}
          </button>
        ))}
      </nav>
    </header>
  )
}
