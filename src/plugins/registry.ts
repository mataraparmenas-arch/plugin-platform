import type {
  PluginManifest,
  LifecycleState,
  Permission,
  LogEntry,
  PluginContributions,
  SidebarWidget,
  Command,
  EditorButton,
  SettingsTab,
  PersistedState
} from '../types/plugin'
import { createHostAPI } from './hostAPI'

const STORAGE_KEY = 'plugin-platform-state-v1'

let logSeq = 0

/**
 * PluginManager — the core registry + lifecycle engine.
 * registerPlugin / unregisterPlugin / getPlugin / listPlugins
 * Lifecycle: install -> load -> activate -> deactivate -> uninstall
 * Hooks: onLoad, activate, deactivate, onUnload, onSettingsChange
 */
export class PluginManager {
  private plugins = new Map<string, PluginManifest>()
  private states = new Map<string, LifecycleState>()
  private granted = new Map<string, Permission[]>()
  private contributions = new Map<string, PluginContributions>()
  private settings = new Map<string, Record<string, unknown>>()
  private listeners = new Set<() => void>()
  logs: LogEntry[] = []
  toastHandler: ((msg: string) => void) | null = null

  subscribe(fn: () => void) {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }
  private notify() {
    this.listeners.forEach((fn) => fn())
    this.persist()
  }

  // ---- Registry API ----
  registerPlugin(manifest: PluginManifest) {
    if (this.plugins.has(manifest.id)) {
      this.addLog(manifest.id, `registerPlugin: already registered, replacing`, 'warn')
    }
    this.plugins.set(manifest.id, manifest)
    if (!this.states.has(manifest.id)) this.states.set(manifest.id, 'not-installed')
    if (!this.contributions.has(manifest.id)) {
      this.contributions.set(manifest.id, { sidebarWidgets: [], commands: [], editorButtons: [], settingsTabs: [] })
    }
    this.addLog(manifest.id, `registered v${manifest.version}`)
    this.notify()
  }

  unregisterPlugin(id: string) {
    const p = this.plugins.get(id)
    if (!p) return
    if (this.states.get(id) === 'enabled') {
      // deactivate first
      try { p.deactivate?.(this.hostFor(id)) } catch { /* ignore */ }
    }
    this.plugins.delete(id)
    this.states.delete(id)
    this.granted.delete(id)
    this.contributions.delete(id)
    this.addLog(id, 'unregistered')
    this.notify()
  }

  getPlugin(id: string) {
    return this.plugins.get(id)
  }

  listPlugins(): PluginManifest[] {
    return Array.from(this.plugins.values())
  }

  getState(id: string): LifecycleState {
    return this.states.get(id) ?? 'not-installed'
  }

  getGranted(id: string): Permission[] {
    return this.granted.get(id) ?? []
  }

  getSettings(id: string): Record<string, unknown> {
    return this.settings.get(id) ?? {}
  }

  setSettings(id: string, settings: Record<string, unknown>) {
    this.settings.set(id, settings)
    const p = this.plugins.get(id)
    if (p?.onSettingsChange) {
      try {
        p.onSettingsChange(settings, this.hostFor(id))
        this.addLog(id, 'settings changed')
      } catch (e) {
        this.addLog(id, `settings error: ${(e as Error).message}`, 'error')
      }
    }
    this.notify()
  }

  getContributions(id: string): PluginContributions {
    return (
      this.contributions.get(id) ?? { sidebarWidgets: [], commands: [], editorButtons: [], settingsTabs: [] }
    )
  }

  /** All contributions from enabled plugins (for rendering widgets/commands) */
  allContributions(): PluginContributions {
    const out: PluginContributions = { sidebarWidgets: [], commands: [], editorButtons: [], settingsTabs: [] }
    for (const [id, state] of this.states) {
      if (state !== 'enabled') continue
      const c = this.contributions.get(id)
      if (!c) continue
      out.sidebarWidgets.push(...c.sidebarWidgets)
      out.commands.push(...c.commands)
      out.editorButtons.push(...c.editorButtons)
      out.settingsTabs.push(...c.settingsTabs)
    }
    return out
  }

  addContribution(
    pluginId: string,
    kind: 'sidebarWidgets' | 'commands' | 'editorButtons' | 'settingsTabs',
    item: SidebarWidget | Command | EditorButton | SettingsTab
  ) {
    const c = this.contributions.get(pluginId)
    if (!c) return
    ;(c[kind] as unknown[]).push(item)
    this.addLog(pluginId, `registered ${kind.slice(0, -1)}: ${(item as { title: string }).title}`)
    this.notify()
  }

  addLog(plugin: string, message: string, level: LogEntry['level'] = 'info') {
    const time = new Date().toLocaleTimeString('en-GB')
    this.logs.unshift({ id: ++logSeq, time, plugin, message, level })
    if (this.logs.length > 200) this.logs.pop()
    this.notify()
  }

  clearLogs() {
    this.logs = []
    this.notify()
  }

  private hostFor(id: string) {
    return createHostAPI(id, this.getGranted(id), {
      addLog: (p, m, l) => this.addLog(p, m, l),
      addContribution: (pid, kind, item) => this.addContribution(pid, kind, item),
      showToast: (msg) => this.toastHandler?.(msg)
    })
  }

  // ---- Lifecycle ----
  async install(id: string, grantedPermissions: Permission[]): Promise<boolean> {
    const p = this.plugins.get(id)
    if (!p) return false
    this.granted.set(id, grantedPermissions)
    this.states.set(id, 'loading')
    this.addLog(id, 'installing…')
    this.notify()
    try {
      // load phase
      await p.onLoad?.(this.hostFor(id))
      this.addLog(id, 'loaded')
      this.states.set(id, 'installed')
      this.addLog(id, 'installed', 'success')
      this.notify()
      return true
    } catch (e) {
      this.states.set(id, 'error')
      this.addLog(id, `load failed: ${(e as Error).message}`, 'error')
      this.notify()
      return false
    }
  }

  async uninstall(id: string) {
    const p = this.plugins.get(id)
    if (!p) return
    if (this.states.get(id) === 'enabled') {
      await this.disable(id)
    }
    try {
      await p.onUnload?.(this.hostFor(id))
    } catch { /* ignore */ }
    this.states.set(id, 'not-installed')
    this.granted.delete(id)
    // clear contributions
    this.contributions.set(id, { sidebarWidgets: [], commands: [], editorButtons: [], settingsTabs: [] })
    this.addLog(id, 'uninstalled')
    this.notify()
  }

  async enable(id: string): Promise<boolean> {
    const p = this.plugins.get(id)
    if (!p) return false
    const state = this.getState(id)
    if (state === 'not-installed') {
      this.addLog(id, 'cannot enable: not installed', 'error')
      return false
    }
    if (state === 'enabled') return true
    this.states.set(id, 'loading')
    this.notify()
    try {
      await p.activate?.(this.hostFor(id))
      this.states.set(id, 'enabled')
      this.addLog(id, 'activated', 'success')
      this.notify()
      return true
    } catch (e) {
      this.states.set(id, 'error')
      this.addLog(id, `activate failed: ${(e as Error).message}`, 'error')
      this.notify()
      return false
    }
  }

  async disable(id: string): Promise<boolean> {
    const p = this.plugins.get(id)
    if (!p) return false
    try {
      await p.deactivate?.(this.hostFor(id))
    } catch (e) {
      this.addLog(id, `deactivate error: ${(e as Error).message}`, 'error')
    }
    this.states.set(id, 'disabled')
    this.addLog(id, 'deactivated')
    this.notify()
    return true
  }

  async toggle(id: string) {
    if (this.getState(id) === 'enabled') await this.disable(id)
    else await this.enable(id)
  }

  // ---- Persistence ----
  persist() {
    try {
      const installed: Record<string, boolean> = {}
      const enabled: Record<string, boolean> = {}
      const granted: Record<string, Permission[]> = {}
      const settings: Record<string, Record<string, unknown>> = {}
      for (const [id, s] of this.states) {
        if (s !== 'not-installed') installed[id] = true
        if (s === 'enabled') enabled[id] = true
      }
      for (const [id, g] of this.granted) granted[id] = g
      for (const [id, s] of this.settings) settings[id] = s
      const customPlugins = this.listPlugins().filter((p) => p.customCode)
      const data: PersistedState = { installed, enabled, granted, customPlugins, settings }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch { /* storage unavailable */ }
  }

  restore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const data = JSON.parse(raw) as PersistedState
      for (const [id, g] of Object.entries(data.granted ?? {})) this.granted.set(id, g)
      for (const [id, s] of Object.entries(data.settings ?? {})) this.settings.set(id, s)
      // custom plugins restored by caller via register
      return data
    } catch {
      return null
    }
  }

  exportConfig(): string {
    this.persist()
    return localStorage.getItem(STORAGE_KEY) ?? '{}'
  }

  async importConfig(json: string): Promise<{ ok: boolean; message: string }> {
    try {
      const data = JSON.parse(json) as PersistedState
      localStorage.setItem(STORAGE_KEY, json)
      // re-apply: install/enable states for known plugins
      for (const p of this.listPlugins()) {
        const shouldInstall = data.installed?.[p.id]
        const shouldEnable = data.enabled?.[p.id]
        const g = data.granted?.[p.id] ?? p.permissions
        if (shouldInstall && this.getState(p.id) === 'not-installed') {
          await this.install(p.id, g)
        }
        if (shouldEnable && this.getState(p.id) !== 'enabled') {
          await this.enable(p.id)
        }
        if (!shouldInstall && this.getState(p.id) !== 'not-installed') {
          await this.uninstall(p.id)
        }
      }
      this.addLog('system', 'config imported', 'success')
      this.notify()
      return { ok: true, message: 'Config imported successfully' }
    } catch (e) {
      return { ok: false, message: `Import failed: ${(e as Error).message}` }
    }
  }
}

export const pluginManager = new PluginManager()
