import { useState } from 'react'
import { CATEGORIES } from '../data/plugins'
import type { PluginManifest } from '../types/plugin'

interface Props {
  plugins: PluginManifest[]
  typeFilter: 'plugin' | 'theme' | 'all'
  setTypeFilter: (t: 'plugin' | 'theme' | 'all') => void
  selectedCats: Set<string>
  toggleCat: (c: string) => void
  selectedPayments: Set<string>
  togglePayment: (p: string) => void
  onlyInstalled: boolean
  setOnlyInstalled: (v: boolean) => void
  view: 'marketplace' | 'installed'
  setView: (v: 'marketplace' | 'installed') => void
  onCreate: () => void
  onExport: () => void
  onImport: () => void
}

const CAT_ICONS: Record<string, string> = {
  Integrations: '✦', Files: '▤', Editing: '✎', Automation: '✦', AI: '✦', Links: '↔', Commands: '⌘', Sidebar: '▦', Visualization: '◐', Navigation: '⌖'
}

export default function Sidebar(props: Props) {
  const [showMore, setShowMore] = useState(false)
  const pluginCount = props.plugins.filter((p) => (p.type ?? 'plugin') === 'plugin').length
  const themeCount = props.plugins.filter((p) => p.type === 'theme').length
  const catCounts = new Map<string, number>()
  for (const p of props.plugins) for (const c of p.category) catCounts.set(c, (catCounts.get(c) ?? 0) + 1)
  const visibleCats = showMore ? CATEGORIES : CATEGORIES.slice(0, 10)
  const payments = [
    { label: 'Free', count: props.plugins.filter((p) => p.price === 'Free').length },
    { label: 'Paid', count: props.plugins.filter((p) => p.price === 'Paid').length },
    { label: 'Optional', count: props.plugins.filter((p) => p.price === 'Optional').length }
  ]

  return (
    <aside className="w-[240px] shrink-0 hidden md:block overflow-y-auto pr-2 pb-8">
      {/* TYPE */}
      <p className="text-[11px] tracking-[0.2em] text-muted font-semibold mb-2 mt-1">TYPE</p>
      <div className="space-y-1 mb-6">
        <button
          onClick={() => props.setTypeFilter('plugin')}
          className={`w-full text-left px-3 py-1.5 rounded-full text-sm font-semibold flex justify-between ${props.typeFilter === 'plugin' ? 'bg-accent text-white' : 'text-gray-200 hover:bg-card'}`}
        >
          <span>Plugins</span><span className="opacity-80">{pluginCount.toLocaleString()}</span>
        </button>
        <button
          onClick={() => props.setTypeFilter('theme')}
          className={`w-full text-left px-3 py-1.5 rounded-full text-sm flex justify-between ${props.typeFilter === 'theme' ? 'bg-accent text-white font-semibold' : 'text-gray-200 hover:bg-card'}`}
        >
          <span className="flex items-center gap-2"><span className={`w-4 h-4 rounded-full border ${props.typeFilter === 'theme' ? 'border-white bg-white/20' : 'border-gray-500'}`} />Themes</span>
          <span className="text-muted">{themeCount}</span>
        </button>
        <button
          onClick={() => props.setTypeFilter('all')}
          className={`w-full text-left px-3 py-1.5 rounded-full text-sm ${props.typeFilter === 'all' ? 'bg-accent text-white font-semibold' : 'text-gray-200 hover:bg-card'}`}
        >
          All Types
        </button>
      </div>

      {/* CATEGORIES */}
      <p className="text-[11px] tracking-[0.2em] text-muted font-semibold mb-2">CATEGORIES</p>
      <div className="space-y-0.5 mb-2">
        {visibleCats.map((c) => {
          const active = props.selectedCats.has(c)
          return (
            <button key={c} onClick={() => props.toggleCat(c)} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm ${active ? 'bg-card2 border border-line text-white font-semibold' : 'text-gray-200 hover:bg-card'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${active ? 'bg-accent text-white' : 'border border-gray-600 text-transparent'}`}>✓</span>
              <span className="w-4 text-center text-muted text-xs">{CAT_ICONS[c] ?? '•'}</span>
              <span className="flex-1 text-left">{c}</span>
              <span className="text-muted text-xs">{catCounts.get(c) ?? 0}</span>
            </button>
          )
        })}
      </div>
      <button onClick={() => setShowMore(!showMore)} className="text-sm font-semibold text-white mb-6 hover:text-accent">{showMore ? 'Show less' : 'Show more'}</button>

      {/* PAYMENTS */}
      <p className="text-[11px] tracking-[0.2em] text-muted font-semibold mb-2">PAYMENTS</p>
      <div className="space-y-0.5 mb-6">
        {payments.map((p) => {
          const active = props.selectedPayments.has(p.label)
          return (
            <button key={p.label} onClick={() => props.togglePayment(p.label)} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm ${active ? 'bg-card2 border border-line text-white font-semibold' : 'text-gray-200 hover:bg-card'}`}>
              <span className={`w-5 h-5 rounded flex items-center justify-center text-[10px] ${active ? 'bg-accent text-white' : 'border border-gray-600 text-transparent'}`}>✓</span>
              <span className="flex-1 text-left">{p.label}</span>
              <span className="text-muted text-xs">{p.count.toLocaleString()}</span>
            </button>
          )
        })}
      </div>

      {/* MANAGE */}
      <p className="text-[11px] tracking-[0.2em] text-muted font-semibold mb-2">MANAGE</p>
      <div className="space-y-2">
        <button onClick={() => props.setView(props.view === 'installed' ? 'marketplace' : 'installed')} className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold ${props.view === 'installed' ? 'bg-accent text-white' : 'bg-card border border-line text-white hover:bg-card2'}`}>
          {props.view === 'installed' ? '← Back to Marketplace' : 'Installed Plugins'}
        </button>
        <label className="flex items-center gap-2 text-sm text-gray-200 cursor-pointer px-1">
          <input type="checkbox" checked={props.onlyInstalled} onChange={(e) => props.setOnlyInstalled(e.target.checked)} className="accent-[#8B5CF6] w-4 h-4" />
          Only Installed
        </label>
        <button onClick={props.onCreate} className="w-full px-3 py-2 rounded-lg text-sm font-semibold bg-white text-black hover:bg-gray-200">+ Create Plugin</button>
        <div className="flex gap-2">
          <button onClick={props.onExport} className="flex-1 px-2 py-1.5 rounded-lg text-xs bg-card border border-line text-white hover:bg-card2">Export JSON</button>
          <button onClick={props.onImport} className="flex-1 px-2 py-1.5 rounded-lg text-xs bg-card border border-line text-white hover:bg-card2">Import</button>
        </div>
        <input type="file" id="import-file" accept=".json" className="hidden" />
      </div>
    </aside>
  )
}
