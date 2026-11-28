import type { PluginManifest, LifecycleState } from '../types/plugin'
import { formatDownloads } from '../data/plugins'

export function ScoreCircle({ score }: { score: number }) {
  const green = score >= 83
  const r = 16
  const c = 2 * Math.PI * r
  const offset = c - (score / 100) * c
  return (
    <div className="relative w-10 h-10 shrink-0" title={`Score ${score}`}>
      <svg viewBox="0 0 40 40" className="w-10 h-10 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="#333" strokeWidth="2.5" />
        <circle
          cx="20" cy="20" r={r} fill="none"
          stroke={green ? '#22C55E' : '#E5E7EB'}
          strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center text-[11px] font-bold ${green ? 'text-green-400' : 'text-gray-200'}`}>
        {score}
      </span>
    </div>
  )
}

export function PluginIcon({ icon, color, size = 'md' }: { icon: string; color: string; size?: 'md' | 'lg' | 'sm' }) {
  const cls = size === 'lg' ? 'w-14 h-14 rounded-xl text-lg' : size === 'sm' ? 'w-8 h-8 rounded-lg text-xs' : 'w-11 h-11 rounded-lg text-sm'
  return (
    <div className={`${cls} flex items-center justify-center font-bold text-white shrink-0`} style={{ background: color }}>
      <span className="drop-shadow">{icon}</span>
    </div>
  )
}

export function StatusBadge({ state }: { state: LifecycleState }) {
  if (state === 'enabled') return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/40">Active</span>
  if (state === 'disabled' || state === 'installed') return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-500/20 text-gray-300 border border-gray-500/40">Disabled</span>
  if (state === 'error') return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/40">Error</span>
  if (state === 'loading') return <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/40">Loading</span>
  return null
}

interface Props {
  plugin: PluginManifest
  state: LifecycleState
  view: 'cards' | 'list'
  onClick: () => void
  onInstall: (e: React.MouseEvent) => void
}

export default function PluginCard({ plugin, state, view, onClick, onInstall }: Props) {
  if (view === 'list') {
    return (
      <button onClick={onClick} className="w-full text-left flex items-center gap-4 bg-card hover:bg-card2 border border-line rounded-xl p-4 transition">
        <PluginIcon icon={plugin.icon} color={plugin.color} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white truncate">{plugin.name}</span>
            <StatusBadge state={state} />
            <span className="text-xs text-muted">{plugin.price === 'Free' ? 'Free' : plugin.priceAmount ?? plugin.price}</span>
          </div>
          <p className="text-sm text-muted line-clamp-2">{plugin.description}</p>
          <p className="text-xs text-muted mt-1">{plugin.author} · v{plugin.version} · {formatDownloads(plugin.downloads)} downloads · {plugin.category.join(', ')}</p>
        </div>
        <ScoreCircle score={plugin.score} />
        {state === 'not-installed' ? (
          <span onClick={onInstall} className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-accent hover:bg-accent2 text-white cursor-pointer">Install</span>
        ) : (
          <span className="shrink-0 text-xs text-muted">{state === 'enabled' ? 'Enabled' : 'Installed'}</span>
        )}
      </button>
    )
  }
  return (
    <button onClick={onClick} className="text-left bg-card hover:bg-card2 border border-line rounded-xl p-4 transition flex flex-col min-h-[110px]">
      <div className="flex items-start gap-3">
        <PluginIcon icon={plugin.icon} color={plugin.color} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white truncate">{plugin.name}</span>
            <StatusBadge state={state} />
          </div>
          <p className="text-[13px] text-muted leading-snug line-clamp-2 mt-1">{plugin.description}</p>
        </div>
        <ScoreCircle score={plugin.score} />
      </div>
      <div className="mt-auto pt-3 flex items-center justify-between">
        <span className="text-[11px] text-muted">{formatDownloads(plugin.downloads)} downloads · v{plugin.version}</span>
        {state === 'not-installed' ? (
          <span onClick={onInstall} className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-accent hover:bg-accent2 text-white cursor-pointer">Install</span>
        ) : (
          <span className="text-[11px] text-muted">{state === 'enabled' ? '● Enabled' : 'Installed'}</span>
        )}
      </div>
    </button>
  )
}
