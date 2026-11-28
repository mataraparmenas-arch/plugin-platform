import type { ReactNode } from 'react'

export type Permission =
  | 'read-notes'
  | 'write-files'
  | 'network'
  | 'clipboard'
  | 'execute-code'
  | 'vault-access'
  | 'system'

export const PERMISSION_LABELS: Record<Permission, string> = {
  'read-notes': 'Read Notes',
  'write-files': 'Write Files',
  'network': 'Network Access',
  'clipboard': 'Clipboard Access',
  'execute-code': 'Execute Code',
  'vault-access': 'Vault Access',
  'system': 'System Access'
}

export const PERMISSION_DESCRIPTIONS: Record<Permission, string> = {
  'read-notes': 'Read note content in your vault',
  'write-files': 'Create and modify files',
  'network': 'Make network requests to external services',
  'clipboard': 'Read and write to the clipboard',
  'execute-code': 'Run JavaScript / template code',
  'vault-access': 'Access vault structure and metadata',
  'system': 'Interact with system features'
}

export type LifecycleState =
  | 'not-installed'
  | 'installed'
  | 'loading'
  | 'enabled'
  | 'disabled'
  | 'error'

export type PluginType = 'plugin' | 'theme'
export type PriceType = 'Free' | 'Paid' | 'Optional'

export interface SidebarWidget {
  id: string
  title: string
  render: () => ReactNode
}

export interface Command {
  id: string
  title: string
  run: () => void | Promise<void>
}

export interface EditorButton {
  id: string
  title: string
  icon?: string
  onClick: () => void
}

export interface SettingsTab {
  id: string
  title: string
  render: () => ReactNode
}

export interface PluginContributions {
  sidebarWidgets: SidebarWidget[]
  commands: Command[]
  editorButtons: EditorButton[]
  settingsTabs: SettingsTab[]
}

export interface HostAPI {
  pluginId: string
  notes: {
    read: (id: string) => Promise<string>
    write: (id: string, content: string) => Promise<void>
    list: () => Promise<string[]>
  }
  ui: {
    showToast: (message: string) => void
    registerSidebar: (widget: SidebarWidget) => void
    registerCommand: (cmd: Command) => void
    registerEditorButton: (btn: EditorButton) => void
    registerSettingsTab: (tab: SettingsTab) => void
  }
  storage: {
    get: <T = unknown>(key: string) => Promise<T | null>
    set: (key: string, value: unknown) => Promise<void>
    remove: (key: string) => Promise<void>
  }
  clipboard: {
    read: () => Promise<string>
    write: (text: string) => Promise<void>
  }
  network: {
    fetch: (url: string, init?: RequestInit) => Promise<Response>
  }
  log: (message: string) => void
}

export interface VersionEntry {
  version: string
  date: string
  notes: string
}

export interface PluginManifest {
  id: string
  name: string
  version: string
  author: string
  description: string
  longDescription?: string
  icon: string
  color: string
  category: string[]
  tags: string[]
  score: number
  downloads: number
  price: PriceType
  priceAmount?: string
  permissions: Permission[]
  type?: PluginType
  // Lifecycle hooks (called by PluginManager)
  onLoad?: (host: HostAPI) => void | Promise<void>
  activate?: (host: HostAPI) => void | Promise<void>
  deactivate?: (host: HostAPI) => void | Promise<void>
  onUnload?: (host: HostAPI) => void | Promise<void>
  onSettingsChange?: (settings: Record<string, unknown>, host: HostAPI) => void
  entry?: () => ReactNode
  versionHistory?: VersionEntry[]
  screenshots?: string[]
  // Creator-generated code
  customCode?: string
}

export interface LogEntry {
  id: number
  time: string
  plugin: string
  message: string
  level: 'info' | 'warn' | 'error' | 'success'
}

export interface PersistedState {
  installed: Record<string, boolean>
  enabled: Record<string, boolean>
  granted: Record<string, Permission[]>
  customPlugins: PluginManifest[]
  settings: Record<string, Record<string, unknown>>
}
