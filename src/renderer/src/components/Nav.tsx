import clsx from 'clsx'
import { Logo } from './Logo'

export type PageId = 'download' | 'queue' | 'history' | 'settings'

const items: { id: PageId; label: string; icon: string }[] = [
  { id: 'download', label: 'Télécharger', icon: '↓' },
  { id: 'queue', label: 'File', icon: '☰' },
  { id: 'history', label: 'Historique', icon: '◷' },
  { id: 'settings', label: 'Paramètres', icon: '⚙' }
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
    <>
      <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-ink-line bg-ink/60 px-4 py-5">
        <div className="mb-8 flex items-center gap-3 px-1">
          <Logo size={34} />
          <div>
            <div className="text-lg font-semibold tracking-tight text-white">ManiaLink</div>
            <div className="text-xs text-mist">Vidéos en un lien</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={clsx(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition',
                page === item.id
                  ? 'bg-accent/15 text-accent'
                  : 'text-mist-bright hover:bg-ink-mute'
              )}
            >
              <span className="flex items-center gap-2">
                <span className="w-4 text-center opacity-70">{item.icon}</span>
                {item.label}
              </span>
              {item.id === 'queue' && queueCount > 0 && (
                <span className="rounded-md bg-accent/20 px-1.5 py-0.5 text-[11px] font-medium text-accent">
                  {queueCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      <nav className="fixed bottom-0 left-0 right-0 z-20 flex border-t border-ink-line bg-ink/95 backdrop-blur md:hidden">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={clsx(
              'relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px]',
              page === item.id ? 'text-accent' : 'text-mist'
            )}
          >
            <span className="text-base leading-none">{item.icon}</span>
            {item.label}
            {item.id === 'queue' && queueCount > 0 && (
              <span className="absolute right-[18%] top-1 h-1.5 w-1.5 rounded-full bg-accent" />
            )}
          </button>
        ))}
      </nav>
    </>
  )
}
