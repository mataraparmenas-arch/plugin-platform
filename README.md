# Plugin Platform — Obsidian-style Marketplace

Extensible plugin platform with modular extension architecture, custom components, plugin registration, permissions and lifecycle management. Built with React + TypeScript + Vite + Tailwind CSS.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
```

## Features

- **Marketplace** — 32 demo plugins/themes (Local REST API, Templater, BRAT, Homepage, QuickAdd, Copilot, Lazy Loader, Claudian, Maps, Zotero, Terminal, Agent Client, Readwise, Linter, Dataview, Calendar, Excalidraw, …) with live search, multi-select category/payment filters, filter pills, sort (Popular / Name A–Z / Highest Score / Most Downloads) and Cards/List views.
- **Plugin Detail** — full description, screenshot placeholders, version history, permissions, Install/Uninstall, Enable/Disable, Settings (persisted via `onSettingsChange`).
- **Permissions** — install opens a permission request modal ("This plugin wants: Read Notes, Network Access"). Allow installs + activates; Deny logs `permission denied` and leaves the plugin disabled.
- **Installed page** — enable/disable switches, lifecycle status badges (Active / Disabled / Error / Loading), and a lifecycle console log (`[Templater] activated`, `[Copilot] permission denied: network`).
- **Creator / Playground** — "Create Plugin" form (name, category, permission checkboxes, color/icon, sandboxed JS template) with live card preview. The plugin is registered in the registry instantly and can be installed/enabled like any built-in plugin. Custom code runs via `new Function('host','module','exports', code)` with only the scoped Host API in scope.
- **Persistence** — installed/enabled/granted/settings/custom plugins saved to `localStorage` (`plugin-platform-state-v1`); Export/Import as JSON.

## Architecture

```
src/types/plugin.ts        Manifest, Permission, LifecycleState, HostAPI, contributions
src/plugins/registry.ts    PluginManager: registerPlugin / unregisterPlugin / getPlugin / listPlugins,
                           install -> load -> activate -> deactivate -> uninstall
                           hooks: onLoad, activate, deactivate, onUnload, onSettingsChange
src/plugins/hostAPI.ts     Sandboxed, permission-scoped, frozen Host API per plugin:
                           notes {read,write,list}, ui {showToast,registerSidebar,registerCommand,
                           registerEditorButton,registerSettingsTab}, storage {get,set,remove},
                           clipboard, network, log. Plugins cannot access the registry or each other.
src/plugins/builtin/       Built-in plugins with real activate/deactivate that register
                           sidebar widgets, commands, editor buttons and settings tabs
src/data/plugins.ts        32 plugin/theme manifests
src/components/            Sidebar, PluginCard (score ring), PluginDetail, PermissionModal,
                           PluginCreator, InstalledPanel
src/App.tsx                Marketplace shell, filters, toasts, active-widget strip, Cmd+K search
```

### Lifecycle states
`not-installed → loading → installed → enabled (active) / disabled / error`

### Writing a plugin

```ts
const manifest: PluginManifest = {
  id: 'my-plugin', name: 'My Plugin', version: '1.0.0', author: 'You',
  description: '…', icon: '✦', color: '#8B5CF6',
  category: ['Automation'], tags: ['demo'], score: 90, downloads: 0,
  price: 'Free', permissions: ['read-notes', 'network'],
  onLoad: async (host) => { /* load phase */ },
  activate: async (host) => {
    host.ui.registerCommand({ id: 'x:cmd', title: 'Run X', run: () => host.ui.showToast('Hi') })
    host.ui.registerSidebar({ id: 'x:w', title: 'X', render: () => '…' })
  },
  deactivate: async (host) => { /* cleanup */ },
  onUnload: async (host) => { /* final cleanup */ },
  onSettingsChange: (settings, host) => { /* react to settings */ }
}
pluginManager.registerPlugin(manifest)
```
