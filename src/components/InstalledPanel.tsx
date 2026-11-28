import type { PluginManifest } from '../types/plugin'
import { pluginManager } from '../plugins/registry'
import { PluginIcon, StatusBadge } from './PluginCard'
import { formatDownloads } from '../data/plugins'

interface Props {
  installed: PluginManifest[]
  onOpen: (p: PluginManifest) => void
  onToggle: (id: string) => void
  onUninstall: (id: string) => void
  logs: typeof pluginManager.logs
  onClearLogs: () => void
}

export default function InstalledPanel({ installed, onOpen, onToggle, onUninstall, logs, onClearLogs }: Props) {
  const enabledCount = installed.filter((p) => pluginManager.getState(p.id) === 'enabled').length
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white">Installed Plugins</h2>
        <p className="text-muted mt-1">{installed.length} installed · {enabledCount} active</p>
      </div>

      {installed.length === 0 ? (
        <div className="bg-card border border-line rounded-2xl p-10 text-center">
          <p className="text-4xl mb-3">📦</p>
          <p className="text-white font-semibold">No plugins installed yet</p>
          <p className="text-muted text-sm mt-1">Install plugins from the marketplace to see them here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {installed.map((p) => {
            const state = pluginManager.getState(p.id)
            const enabled = state === 'enabled'
            return (
              <div key={p.id} className="flex items-center gap-4 bg-card border border-line rounded-xl p-4">
                <button onClick={() => onOpen(p)} className="flex items-center gap-4 flex-1 min-w-0 text-left">
                  <PluginIcon icon={p.icon} color={p.color} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white truncate">{p.name}</span>
                      <StatusBadge state={state} />
                    </div>
                    <p className="text-xs text-muted">v{p.version} · {formatDownloads(p.downloads)} downloads · {p.category.join(', ')}</p>
                  </div>
                </button>
                <button
                  onClick={() => onToggle(p.id)}
                  className={`relative w-12 h-7 rounded-full transition shrink-0 ${enabled ? 'bg-green-500' : 'bg-gray-600'}`}
                  title={enabled ? 'Disable' : 'Enable'}
                >
                  <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${enabled ? 'left-6' : 'left-1'}`} />
                </button>
                <button onClick={() => onUninstall(p.id)} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/40 text-red-400 hover:bg-red-500/25 shrink-0">Uninstall</button>
              </div>
            )
          })}
        </div>
      )}

      {/* Console */}
      <div className="bg-black border border-line rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-card">
          <span className="font-mono text-sm text-white font-semibold">▣ Lifecycle Console</span>
          <button onClick={onClearLogs} className="text-xs text-muted hover:text-white">Clear</button>
        </div>
        <div className="p-4 font-mono text-xs space-y-1 max-h-64 overflow-y-auto">
          {logs.length === 0 ? (
            <p className="text-muted">No lifecycle events yet. Install and enable a plugin.</p>
          ) : (
            logs.map((l) => (
              <p key={l.id} className={l.level === 'error' ? 'text-red-400' : l.level === 'success' ? 'text-green-400' : l.level === 'warn' ? 'text-yellow-400' : 'text-gray-300'}>
                <span className="text-muted">[{l.time}]</span> <span className="text-accent">[{l.plugin}]</span> {l.message}
              </p>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
