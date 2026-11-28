import { useState } from 'react'
import type { Permission } from '../types/plugin'
import { PERMISSION_LABELS } from '../types/plugin'
import { CATEGORIES } from '../data/plugins'
import { PluginIcon, ScoreCircle } from './PluginCard'

interface Props {
  onClose: () => void
  onCreate: (data: {
    name: string
    description: string
    category: string
    permissions: Permission[]
    color: string
    icon: string
    code: string
  }) => void
}

const COLORS = ['#8B5CF6', '#3B82F6', '#22C55E', '#EC4899', '#F59E0B', '#2DD4BF', '#EF4444']
const ICONS = ['✦', '✎', '▦', '◐', '⌘', '↗', '◷', '⑂']

const CODE_TEMPLATE = `// Runs in the plugin sandbox with a scoped Host API.
// Available: host.notes, host.ui, host.storage, host.clipboard, host.network, host.log
async function activate(host) {
  host.log('Hello from my plugin!')
  host.ui.showToast('My plugin is active 🎉')
  host.ui.registerCommand({
    id: 'my-plugin:hello',
    title: 'Say Hello',
    run: () => host.ui.showToast('Hello from My Plugin!')
  })
  host.ui.registerSidebar({
    id: 'my-plugin:widget',
    title: 'My Widget',
    render: () => 'Custom sidebar widget rendered by my plugin.'
  })
  await host.storage.set('greeting', 'Hello!')
}
async function deactivate(host) {
  host.log('My plugin deactivated')
}
module.exports = { activate, deactivate }`

export default function PluginCreator({ onClose, onCreate }: Props) {
  const [name, setName] = useState('My Awesome Plugin')
  const [description, setDescription] = useState('A custom plugin created in the playground.')
  const [category, setCategory] = useState<string>('Automation')
  const [permissions, setPermissions] = useState<Permission[]>(['read-notes'])
  const [color, setColor] = useState(COLORS[0])
  const [icon, setIcon] = useState(ICONS[0])
  const [code, setCode] = useState(CODE_TEMPLATE)

  const togglePerm = (p: Permission) =>
    setPermissions((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))

  const preview = {
    id: 'preview',
    name: name || 'Untitled Plugin',
    description: description || 'No description',
    icon,
    color,
    score: 85
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="bg-card border border-line rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 pb-0">
          <div>
            <h2 className="text-2xl font-bold text-white">Create Plugin</h2>
            <p className="text-sm text-muted">Build a plugin, register it live, and prove extensibility.</p>
          </div>
          <button onClick={onClose} className="text-muted hover:text-white text-xl">✕</button>
        </div>

        <div className="grid md:grid-cols-2 gap-6 p-6">
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">NAME</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full bg-card2 border border-line rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-accent" placeholder="My Plugin" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">DESCRIPTION</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="mt-1 w-full bg-card2 border border-line rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-accent" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">CATEGORY</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full bg-card2 border border-line rounded-xl px-3 py-2.5 text-white text-sm outline-none">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">PERMISSIONS</label>
              <div className="mt-1 space-y-1.5">
                {(Object.keys(PERMISSION_LABELS) as Permission[]).map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm text-gray-200 cursor-pointer">
                    <input type="checkbox" checked={permissions.includes(p)} onChange={() => togglePerm(p)} className="accent-[#8B5CF6] w-4 h-4" />
                    {PERMISSION_LABELS[p]}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">COLOR</label>
              <div className="flex gap-2 mt-1">
                {COLORS.map((c) => (
                  <button key={c} onClick={() => setColor(c)} className={`w-8 h-8 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} />
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">ICON</label>
              <div className="flex gap-2 mt-1 flex-wrap">
                {ICONS.map((i) => (
                  <button key={i} onClick={() => setIcon(i)} className={`w-9 h-9 rounded-lg text-sm font-bold ${icon === i ? 'ring-2 ring-white' : ''}`} style={{ background: color }}>{i}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">CODE TEMPLATE (sandboxed JS)</label>
              <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={14} spellCheck={false} className="mt-1 w-full bg-black border border-line rounded-xl px-3 py-2.5 text-green-300 font-mono text-xs outline-none focus:border-accent" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted tracking-wide">LIVE PREVIEW</label>
              <div className="mt-1 bg-card2 border border-line rounded-xl p-4 flex items-start gap-3">
                <PluginIcon icon={preview.icon} color={preview.color} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white truncate">{preview.name}</p>
                  <p className="text-[13px] text-muted line-clamp-2">{preview.description}</p>
                  <p className="text-[11px] text-muted mt-1">{category} · {permissions.length} permissions · v1.0.0</p>
                </div>
                <ScoreCircle score={preview.score} />
              </div>
              <p className="text-xs text-muted mt-2">On create, the plugin is registered in the PluginManager, appears in the marketplace, and can be installed / enabled like any built-in plugin.</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={() => onCreate({ name, description, category, permissions, color, icon, code })}
            disabled={!name.trim()}
            className="flex-1 py-3 rounded-xl bg-accent hover:bg-accent2 text-white font-semibold disabled:opacity-50"
          >
            Register Plugin
          </button>
          <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-card2 border border-line text-white font-semibold">Cancel</button>
        </div>
      </div>
    </div>
  )
}
