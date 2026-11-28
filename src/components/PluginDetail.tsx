import { useState } from 'react'
import type { PluginManifest, LifecycleState, Permission } from '../types/plugin'
import { PERMISSION_LABELS } from '../types/plugin'
import { PluginIcon, ScoreCircle, StatusBadge } from './PluginCard'
import { formatDownloads } from '../data/plugins'

interface Props {
  plugin: PluginManifest
  state: LifecycleState
  granted: Permission[]
  settings: Record<string, unknown>
  onClose: () => void
  onInstall: () => void
  onUninstall: () => void
  onToggle: () => void
  onSettingsChange: (s: Record<string, unknown>) => void
}

export default function PluginDetail({ plugin, state, granted, settings, onClose, onInstall, onUninstall, onToggle, onSettingsChange }: Props) {
  const [showSettings, setShowSettings] = useState(false)
  const [enabledSetting, setEnabledSetting] = useState<boolean>((settings.enabled as boolean) ?? true)
  const [autoRun, setAutoRun] = useState<boolean>((settings.autoRun as boolean) ?? false)

  const applySettings = (patch: Record<string, unknown>) => {
    const next = { ...settings, ...patch }
    onSettingsChange(next)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="bg-card border border-line rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start gap-4 p-6 pb-0">
          <PluginIcon icon={plugin.icon} color={plugin.color} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-bold text-white">{plugin.name}</h2>
              <StatusBadge state={state} />
            </div>
            <p className="text-sm text-muted">by {plugin.author} · v{plugin.version} · {formatDownloads(plugin.downloads)} downloads</p>
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {plugin.category.map((c) => <span key={c} className="text-[11px] px-2 py-0.5 rounded-full bg-card2 border border-line text-gray-300">{c}</span>)}
              {plugin.tags.map((t) => <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-accent/20 text-accent border border-accent/30">#{t}</span>)}
            </div>
          </div>
          <ScoreCircle score={plugin.score} />
          <button onClick={onClose} className="text-muted hover:text-white text-xl leading-none px-2">✕</button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 py-4 flex-wrap">
          {state === 'not-installed' ? (
            <button onClick={onInstall} className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent2 text-white font-semibold">Install</button>
          ) : (
            <>
              <button onClick={onUninstall} className="px-5 py-2.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 font-semibold hover:bg-red-500/30">Uninstall</button>
              <button onClick={onToggle} className={`px-5 py-2.5 rounded-xl font-semibold ${state === 'enabled' ? 'bg-card2 border border-line text-white' : 'bg-green-600 hover:bg-green-500 text-white'}`}>
                {state === 'enabled' ? 'Disable' : 'Enable'}
              </button>
              <button onClick={() => setShowSettings(!showSettings)} className="px-5 py-2.5 rounded-xl bg-card2 border border-line text-white font-semibold">⚙ Settings</button>
            </>
          )}
          <span className="text-sm text-muted">{plugin.price === 'Free' ? 'Free' : plugin.priceAmount ?? plugin.price}</span>
        </div>

        {showSettings && state !== 'not-installed' && (
          <div className="mx-6 mb-4 bg-card2 border border-line rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-white text-sm">Plugin Settings</h4>
            <label className="flex items-center justify-between text-sm text-gray-200">
              <span>Enabled</span>
              <input type="checkbox" checked={enabledSetting} onChange={(e) => { setEnabledSetting(e.target.checked); applySettings({ enabled: e.target.checked }) }} className="accent-[#8B5CF6] w-4 h-4" />
            </label>
            <label className="flex items-center justify-between text-sm text-gray-200">
              <span>Auto-run on startup</span>
              <input type="checkbox" checked={autoRun} onChange={(e) => { setAutoRun(e.target.checked); applySettings({ autoRun: e.target.checked }) }} className="accent-[#8B5CF6] w-4 h-4" />
            </label>
            <p className="text-xs text-muted">Settings are passed to onSettingsChange() and persisted.</p>
          </div>
        )}

        {/* Screenshots */}
        <div className="px-6 pb-2">
          <h4 className="font-semibold text-white mb-2">Screenshots</h4>
          <div className="grid grid-cols-3 gap-3">
            {(plugin.screenshots ?? ['Overview', 'Settings', 'Workflow']).map((s, i) => (
              <div key={s} className="aspect-video rounded-xl border border-line flex flex-col items-center justify-center gap-1" style={{ background: `linear-gradient(135deg, ${plugin.color}33, #1A1A1C 70%)` }}>
                <span className="text-2xl">{plugin.icon}</span>
                <span className="text-xs text-muted">{s} preview</span>
                <span className="text-[10px] text-muted">screenshot {i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Description */}
        <div className="px-6 py-4">
          <h4 className="font-semibold text-white mb-2">About</h4>
          <p className="text-sm text-gray-300 leading-relaxed">{plugin.longDescription ?? plugin.description}</p>
        </div>

        {/* Permissions */}
        <div className="px-6 pb-4">
          <h4 className="font-semibold text-white mb-2">Permissions</h4>
          {plugin.permissions.length === 0 ? (
            <p className="text-sm text-muted">No special permissions required.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {plugin.permissions.map((p) => (
                <span key={p} className={`text-xs px-2.5 py-1 rounded-full border ${granted.includes(p) ? 'bg-green-500/15 border-green-500/40 text-green-400' : 'bg-card2 border-line text-gray-300'}`}>
                  {PERMISSION_LABELS[p]}{granted.includes(p) ? ' ✓' : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Version history */}
        <div className="px-6 pb-6">
          <h4 className="font-semibold text-white mb-2">Version History</h4>
          <div className="space-y-3">
            {(plugin.versionHistory ?? []).map((v) => (
              <div key={v.version} className="flex gap-3 text-sm">
                <span className="font-mono text-accent shrink-0">v{v.version}</span>
                <div>
                  <p className="text-muted text-xs">{v.date}</p>
                  <p className="text-gray-300">{v.notes}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
