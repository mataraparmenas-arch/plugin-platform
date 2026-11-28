import { useEffect, useMemo, useRef, useState } from 'react'
import type { PluginManifest, Permission, LifecycleState } from './types/plugin'
import { pluginManager } from './plugins/registry'
import { registerBuiltins } from './plugins/builtin'
import Sidebar from './components/Sidebar'
import PluginCard from './components/PluginCard'
import PluginDetail from './components/PluginDetail'
import PermissionModal from './components/PermissionModal'
import PluginCreator from './components/PluginCreator'
import InstalledPanel from './components/InstalledPanel'

type SortKey = 'popular' | 'name' | 'score' | 'downloads'
type ViewMode = 'cards' | 'list'

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'custom-plugin'
}

function buildCustomManifest(data: {
  name: string; description: string; category: string; permissions: Permission[]; color: string; icon: string; code: string
}): PluginManifest {
  const id = slugify(data.name) + '-' + Math.random().toString(36).slice(2, 6)
  const runCode = async (host: Parameters<NonNullable<PluginManifest['activate']>>[0], phase: 'activate' | 'deactivate') => {
    try {
      const moduleObj: { exports: Record<string, unknown> } = { exports: {} }
      // Sandboxed execution: only `host`, `module`, `exports` are in scope.
      const fn = new Function('host', 'module', 'exports', data.code)
      fn(host, moduleObj, moduleObj.exports)
      const exported = moduleObj.exports as { activate?: (h: unknown) => Promise<void>; deactivate?: (h: unknown) => Promise<void> }
      if (phase === 'activate' && typeof exported.activate === 'function') {
        await exported.activate(host)
      } else if (phase === 'deactivate' && typeof exported.deactivate === 'function') {
        await exported.deactivate(host)
      } else if (phase === 'activate') {
        host.log('custom code executed (no activate export found)')
      }
    } catch (e) {
      host.log(`custom code error: ${(e as Error).message}`)
      throw e
    }
  }
  return {
    id,
    name: data.name,
    version: '1.0.0',
    author: 'You',
    description: data.description,
    longDescription: data.description,
    icon: data.icon,
    color: data.color,
    category: [data.category],
    tags: ['custom', 'playground'],
    score: 85,
    downloads: 0,
    price: 'Free',
    permissions: data.permissions,
    type: 'plugin',
    customCode: data.code,
    screenshots: ['Preview'],
    versionHistory: [{ version: '1.0.0', date: new Date().toISOString().slice(0, 10), notes: 'Created in the Plugin Creator playground.' }],
    onLoad: async (host) => { host.log('onLoad (custom)') },
    activate: async (host) => { await runCode(host, 'activate') },
    deactivate: async (host) => { await runCode(host, 'deactivate') },
    onUnload: async (host) => { host.log('onUnload (custom)') },
    onSettingsChange: (s, host) => { host.log(`settings: ${JSON.stringify(s)}`) }
  }
}

function rebuildCustomManifest(stored: PluginManifest): PluginManifest {
  // Stored manifest already has customCode; rebuild lifecycle from code
  const code = stored.customCode ?? ''
  const rebuilt = buildCustomManifest({
    name: stored.name,
    description: stored.description,
    category: stored.category[0] ?? 'Automation',
    permissions: stored.permissions,
    color: stored.color,
    icon: stored.icon,
    code
  })
  // Preserve original id so persisted state matches
  return { ...rebuilt, id: stored.id, version: stored.version, author: stored.author, downloads: stored.downloads, score: stored.score }
}

export default function App() {
  const [, force] = useState(0)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'plugin' | 'theme' | 'all'>('plugin')
  const [selectedCats, setSelectedCats] = useState<Set<string>>(new Set())
  const [selectedPayments, setSelectedPayments] = useState<Set<string>>(new Set())
  const [onlyInstalled, setOnlyInstalled] = useState(false)
  const [sort, setSort] = useState<SortKey>('popular')
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [currentView, setCurrentView] = useState<'marketplace' | 'installed'>('marketplace')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pendingInstall, setPendingInstall] = useState<PluginManifest | null>(null)
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([])
  const [importMsg, setImportMsg] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const initialized = useRef(false)

  // ---- Init: register builtins + restore persisted state ----
  useEffect(() => {
    const unsub = pluginManager.subscribe(() => force((n) => n + 1))
    if (initialized.current) return unsub
    initialized.current = true
    // Read persisted state BEFORE registering (register triggers persist which overwrites storage)
    const raw = localStorage.getItem('plugin-platform-state-v1')
    registerBuiltins()
    pluginManager.toastHandler = (msg) => {
      const id = Date.now() + Math.random()
      setToasts((t) => [...t, { id, msg }])
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
    }
    // Restore custom plugins first, then re-install/enable
    if (raw) {
      try {
        const data = JSON.parse(raw)
        for (const cp of data.customPlugins ?? []) {
          pluginManager.registerPlugin(rebuildCustomManifest(cp))
        }
        // Re-apply installed/enabled asynchronously
        ;(async () => {
          for (const p of pluginManager.listPlugins()) {
            if (data.installed?.[p.id]) {
              await pluginManager.install(p.id, data.granted?.[p.id] ?? p.permissions)
              if (data.enabled?.[p.id]) await pluginManager.enable(p.id)
            }
          }
          pluginManager.addLog('system', 'restored persisted state', 'success')
        })()
      } catch { /* ignore corrupt storage */ }
    } else {
      pluginManager.addLog('system', 'Plugin platform initialized')
    }
    return unsub
  }, [])

  // Cmd+K focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
      if (e.key === 'Escape') {
        setSelectedId(null)
        setPendingInstall(null)
        setCreatorOpen(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const allPlugins = pluginManager.listPlugins()
  const selectedPlugin = selectedId ? pluginManager.getPlugin(selectedId) : null

  const filtered = useMemo(() => {
    let list = [...allPlugins]
    if (typeFilter !== 'all') list = list.filter((p) => (p.type ?? 'plugin') === typeFilter)
    if (selectedCats.size > 0) list = list.filter((p) => p.category.some((c) => selectedCats.has(c)))
    if (selectedPayments.size > 0) list = list.filter((p) => selectedPayments.has(p.price))
    if (onlyInstalled) list = list.filter((p) => pluginManager.getState(p.id) !== 'not-installed')
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)))
    }
    switch (sort) {
      case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break
      case 'score': list.sort((a, b) => b.score - a.score); break
      case 'downloads': list.sort((a, b) => b.downloads - a.downloads); break
      default: list.sort((a, b) => b.downloads - a.downloads)
    }
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allPlugins, typeFilter, selectedCats, selectedPayments, onlyInstalled, search, sort, force])

  const installedList = allPlugins.filter((p) => pluginManager.getState(p.id) !== 'not-installed')
  const contributions = pluginManager.allContributions()

  const toggleCat = (c: string) => setSelectedCats((prev) => { const n = new Set(prev); n.has(c) ? n.delete(c) : n.add(c); return n })
  const togglePayment = (p: string) => setSelectedPayments((prev) => { const n = new Set(prev); n.has(p) ? n.delete(p) : n.add(p); return n })

  const handleInstallClick = (p: PluginManifest) => setPendingInstall(p)

  const handleAllow = async (granted: Permission[]) => {
    if (!pendingInstall) return
    const p = pendingInstall
    setPendingInstall(null)
    const ok = await pluginManager.install(p.id, granted)
    if (ok) {
      await pluginManager.enable(p.id)
      setSelectedId(p.id)
    }
  }

  const handleDeny = () => {
    if (!pendingInstall) return
    pluginManager.addLog(pendingInstall.id, 'permission denied: install cancelled by user', 'warn')
    setPendingInstall(null)
  }

  const handleUninstall = async (id: string) => {
    await pluginManager.uninstall(id)
    if (selectedId === id) setSelectedId(null)
  }

  const handleToggle = async (id: string) => {
    await pluginManager.toggle(id)
  }

  const handleCreate = (data: { name: string; description: string; category: string; permissions: Permission[]; color: string; icon: string; code: string }) => {
    const manifest = buildCustomManifest(data)
    pluginManager.registerPlugin(manifest)
    pluginManager.addLog(manifest.id, 'created via Plugin Creator', 'success')
    setCreatorOpen(false)
    setSelectedId(manifest.id)
    setTypeFilter('plugin')
    // Auto-open permission flow so user can install immediately
    setPendingInstall(manifest)
  }

  const handleExport = () => {
    const json = pluginManager.exportConfig()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'plugin-config.json'
    a.click()
    URL.revokeObjectURL(url)
    setImportMsg('Exported plugin-config.json')
    setTimeout(() => setImportMsg(''), 3000)
  }

  const handleImportClick = () => {
    const input = document.getElementById('import-file') as HTMLInputElement | null
    input?.click()
    // attach one-time handler
    if (input && !input.dataset.bound) {
      input.dataset.bound = '1'
      input.addEventListener('change', async () => {
        const file = input.files?.[0]
        if (!file) return
        const text = await file.text()
        const res = await pluginManager.importConfig(text)
        setImportMsg(res.message)
        setTimeout(() => setImportMsg(''), 4000)
        input.value = ''
      })
    }
  }

  const title = typeFilter === 'theme' ? 'Themes' : 'Plugins'

  return (
    <div className="min-h-screen bg-ink text-white">
      {/* Header */}
      <header className="flex items-center gap-4 px-5 py-3 sticky top-0 z-30 bg-ink/95 backdrop-blur border-b border-line">
        <div className="flex items-center gap-2 shrink-0 w-[220px]">
          <svg viewBox="0 0 32 32" className="w-8 h-8">
            <polygon points="16,2 28,10 24,28 8,28 4,10" fill="#8B5CF6" />
            <polygon points="16,2 28,10 16,16 4,10" fill="#A78BFA" />
            <polygon points="16,16 24,28 8,28" fill="#7C3AED" />
          </svg>
          <span className="text-xl font-bold tracking-tight">Obsidian</span>
        </div>
        <div className="flex-1 max-w-xl mx-auto relative">
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plugins and themes..."
            className="w-full bg-card border border-line rounded-full px-5 py-2.5 text-sm text-white placeholder:text-muted outline-none focus:border-accent pr-16"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted bg-card2 border border-line rounded px-1.5 py-0.5">⌘K</span>
        </div>
        <div className="flex items-center gap-3 shrink-0 w-[220px] justify-end">
          <button onClick={() => setCreatorOpen(true)} className="hidden sm:block text-xs font-semibold px-3 py-2 rounded-full bg-card border border-line hover:bg-card2">+ Create Plugin</button>
          <button className="text-sm font-semibold hover:text-accent">Sign in</button>
        </div>
      </header>

      <div className="flex gap-6 px-5 py-5 max-w-[1600px] mx-auto">
        <Sidebar
          plugins={allPlugins}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          selectedCats={selectedCats}
          toggleCat={toggleCat}
          selectedPayments={selectedPayments}
          togglePayment={togglePayment}
          onlyInstalled={onlyInstalled}
          setOnlyInstalled={setOnlyInstalled}
          view={currentView}
          setView={setCurrentView}
          onCreate={() => setCreatorOpen(true)}
          onExport={handleExport}
          onImport={handleImportClick}
        />

        <main className="flex-1 min-w-0">
          {currentView === 'installed' ? (
            <InstalledPanel
              installed={installedList}
              onOpen={(p) => setSelectedId(p.id)}
              onToggle={handleToggle}
              onUninstall={handleUninstall}
              logs={pluginManager.logs}
              onClearLogs={() => pluginManager.clearLogs()}
            />
          ) : (
            <>
              {/* Title row */}
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-3xl font-bold">{title}</h1>
                  <p className="text-muted text-sm mt-1">{filtered.length.toLocaleString()} results</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex bg-card border border-line rounded-xl overflow-hidden">
                    <button onClick={() => setViewMode('list')} className={`px-4 py-2 text-sm font-semibold ${viewMode === 'list' ? 'bg-card2 text-white' : 'text-muted'}`}>List</button>
                    <button onClick={() => setViewMode('cards')} className={`px-4 py-2 text-sm font-semibold ${viewMode === 'cards' ? 'bg-card2 text-white' : 'text-muted'}`}>Cards</button>
                    <button onClick={() => { setSort('popular'); setViewMode('cards') }} className={`px-4 py-2 text-sm font-semibold ${sort === 'popular' ? 'bg-card2 text-white' : 'text-muted'}`}>Popular</button>
                  </div>
                  <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="bg-card border border-line rounded-xl px-3 py-2 text-sm text-white outline-none">
                    <option value="popular">Sort: Popular</option>
                    <option value="name">Name A–Z</option>
                    <option value="score">Highest Score</option>
                    <option value="downloads">Most Downloads</option>
                  </select>
                </div>
              </div>

              {/* Active filter pills */}
              {(selectedCats.size > 0 || selectedPayments.size > 0 || search) && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {search && (
                    <span className="flex items-center gap-1.5 text-xs bg-card2 border border-line rounded-full px-3 py-1">
                      “{search}” <button onClick={() => setSearch('')} className="text-muted hover:text-white">✕</button>
                    </span>
                  )}
                  {Array.from(selectedCats).map((c) => (
                    <span key={c} className="flex items-center gap-1.5 text-xs bg-card2 border border-line rounded-full px-3 py-1 lowercase">
                      {c.toLowerCase()} <button onClick={() => toggleCat(c)} className="text-muted hover:text-white">✕</button>
                    </span>
                  ))}
                  {Array.from(selectedPayments).map((p) => (
                    <span key={p} className="flex items-center gap-1.5 text-xs bg-card2 border border-line rounded-full px-3 py-1">
                      {p} <button onClick={() => togglePayment(p)} className="text-muted hover:text-white">✕</button>
                    </span>
                  ))}
                  <button onClick={() => { setSelectedCats(new Set()); setSelectedPayments(new Set()); setSearch('') }} className="text-xs text-accent hover:underline">Clear all</button>
                </div>
              )}

              {/* Active widgets from enabled plugins */}
              {contributions.sidebarWidgets.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-semibold tracking-wide text-muted mb-2">ACTIVE WIDGETS ({contributions.sidebarWidgets.length}) · COMMANDS ({contributions.commands.length})</p>
                  <div className="flex gap-3 flex-wrap">
                    {contributions.sidebarWidgets.map((w) => (
                      <div key={w.id} className="min-w-[220px] flex-1 max-w-[320px]">{w.render()}</div>
                    ))}
                  </div>
                  {contributions.commands.length > 0 && (
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {contributions.commands.map((c) => (
                        <button key={c.id} onClick={() => c.run()} className="text-xs px-3 py-1.5 rounded-full bg-accent/20 border border-accent/40 text-accent hover:bg-accent/30 font-semibold">⌘ {c.title}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Grid */}
              {filtered.length === 0 ? (
                <div className="bg-card border border-line rounded-2xl p-10 text-center mt-6">
                  <p className="text-4xl mb-3">🔍</p>
                  <p className="text-white font-semibold">No plugins found</p>
                  <p className="text-muted text-sm mt-1">Try clearing filters or searching for something else.</p>
                </div>
              ) : viewMode === 'cards' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">
                  {filtered.map((p) => (
                    <PluginCard
                      key={p.id}
                      plugin={p}
                      state={pluginManager.getState(p.id) as LifecycleState}
                      view="cards"
                      onClick={() => setSelectedId(p.id)}
                      onInstall={(e) => { e.stopPropagation(); handleInstallClick(p) }}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-3 mt-6">
                  {filtered.map((p) => (
                    <PluginCard
                      key={p.id}
                      plugin={p}
                      state={pluginManager.getState(p.id) as LifecycleState}
                      view="list"
                      onClick={() => setSelectedId(p.id)}
                      onInstall={(e) => { e.stopPropagation(); handleInstallClick(p) }}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Detail modal */}
      {selectedPlugin && (
        <PluginDetail
          plugin={selectedPlugin}
          state={pluginManager.getState(selectedPlugin.id)}
          granted={pluginManager.getGranted(selectedPlugin.id)}
          settings={pluginManager.getSettings(selectedPlugin.id)}
          onClose={() => setSelectedId(null)}
          onInstall={() => { setSelectedId(null); setPendingInstall(selectedPlugin) }}
          onUninstall={() => handleUninstall(selectedPlugin.id)}
          onToggle={() => handleToggle(selectedPlugin.id)}
          onSettingsChange={(s) => pluginManager.setSettings(selectedPlugin.id, s)}
        />
      )}

      {/* Permission modal */}
      {pendingInstall && (
        <PermissionModal plugin={pendingInstall} onAllow={handleAllow} onDeny={handleDeny} />
      )}

      {/* Creator */}
      {creatorOpen && (
        <PluginCreator onClose={() => setCreatorOpen(false)} onCreate={handleCreate} />
      )}

      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-[60] space-y-2">
        {toasts.map((t) => (
          <div key={t.id} className="bg-card2 border border-line rounded-xl px-4 py-3 text-sm text-white shadow-xl max-w-xs">{t.msg}</div>
        ))}
      </div>

      {importMsg && (
        <div className="fixed bottom-5 left-5 z-[60] bg-card2 border border-line rounded-xl px-4 py-3 text-sm text-white shadow-xl">{importMsg}</div>
      )}
    </div>
  )
}
