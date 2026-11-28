import type { PluginManifest, HostAPI } from '../../types/plugin'
import { PLUGINS } from '../../data/plugins'
import { pluginManager } from '../registry'
import React from 'react'

function widget(title: string, body: string, color = '#8B5CF6') {
  return () =>
    React.createElement(
      'div',
      { className: 'rounded-xl border border-line bg-card p-3 text-sm' },
      React.createElement('div', { className: 'font-semibold text-white mb-1', style: { color } }, title),
      React.createElement('p', { className: 'text-muted text-xs leading-relaxed' }, body)
    )
}

function makeActivate(id: string, opts: { toast?: string; commandTitle?: string; sidebarTitle?: string; sidebarBody?: string; editorTitle?: string }) {
  return async (host: HostAPI) => {
    host.log(`activate: ${id}`)
    if (opts.commandTitle) {
      host.ui.registerCommand({
        id: `${id}:cmd`,
        title: opts.commandTitle,
        run: () => host.ui.showToast(opts.toast ?? `${opts.commandTitle} executed`)
      })
    }
    if (opts.sidebarTitle) {
      host.ui.registerSidebar({
        id: `${id}:widget`,
        title: opts.sidebarTitle,
        render: widget(opts.sidebarTitle, opts.sidebarBody ?? 'Active widget from plugin.')
      })
    }
    if (opts.editorTitle) {
      host.ui.registerEditorButton({
        id: `${id}:btn`,
        title: opts.editorTitle,
        onClick: () => host.ui.showToast(`${opts.editorTitle} clicked`)
      })
    }
    host.ui.registerSettingsTab({
      id: `${id}:settings`,
      title: 'Settings',
      render: () =>
        React.createElement(
          'div',
          { className: 'text-sm text-muted' },
          React.createElement('p', null, `Settings for ${id}. Changes are saved via onSettingsChange.`)
        )
    })
    if (opts.toast) host.ui.showToast(opts.toast)
  }
}

const CUSTOM: Record<string, Partial<PluginManifest>> = {
  'templater': { activate: makeActivate('templater', { toast: 'Templater ready', commandTitle: 'Insert Template', sidebarTitle: 'Templater', sidebarBody: 'Insert dynamic templates from the sidebar.', editorTitle: 'Insert Template' }) },
  'copilot': { activate: makeActivate('copilot', { toast: 'Copilot ready', commandTitle: 'Ask Copilot', sidebarTitle: 'Copilot Chat', sidebarBody: 'Chat with your second brain. Ask anything about your notes.', editorTitle: 'Ask AI' }) },
  'quickadd': { activate: makeActivate('quickadd', { toast: 'QuickAdd ready', commandTitle: 'QuickAdd: New Note', sidebarTitle: 'QuickAdd', sidebarBody: 'Capture a note in one keystroke.', editorTitle: 'Quick Add' }) },
  'linter': { activate: makeActivate('linter', { toast: 'Linter ready', commandTitle: 'Lint Current Note', sidebarTitle: 'Linter', sidebarBody: 'Format and style your notes.', editorTitle: 'Lint' }) },
  'dataview': { activate: makeActivate('dataview', { toast: 'Dataview ready', commandTitle: 'Run Dataview Query', sidebarTitle: 'Dataview', sidebarBody: 'Query your vault like a database.', editorTitle: 'Query' }) },
  'calendar': { activate: makeActivate('calendar', { toast: 'Calendar ready', commandTitle: 'Open Calendar', sidebarTitle: 'Calendar', sidebarBody: 'Daily notes at a glance.', editorTitle: 'Calendar' }) },
  'maps': { activate: makeActivate('maps', { toast: 'Maps ready', commandTitle: 'Open Map', sidebarTitle: 'Maps', sidebarBody: 'Display notes on a map.', editorTitle: 'Map' }) },
  'terminal': { activate: makeActivate('terminal', { toast: 'Terminal ready', commandTitle: 'Open Terminal', sidebarTitle: 'Terminal', sidebarBody: 'Shell inside Obsidian.', editorTitle: 'Terminal' }) },
  'smart-connections': { activate: makeActivate('smart-connections', { toast: 'Smart Connections ready', commandTitle: 'Find Related Notes', sidebarTitle: 'Related Notes', sidebarBody: 'AI-discovered connections.', editorTitle: 'Related' }) },
  'hinote': { activate: makeActivate('hinote', { toast: 'HiNote ready', commandTitle: 'Comment on Highlight', sidebarTitle: 'HiNote', sidebarBody: 'Comment on highlights with AI.', editorTitle: 'Comment' }) }
}

export function registerBuiltins() {
  for (const p of PLUGINS) {
    const custom = CUSTOM[p.id]
    const manifest: PluginManifest = {
      ...p,
      onLoad: async (host) => {
        host.log('onLoad')
        await host.storage.set('loadedAt', Date.now())
      },
      activate: custom?.activate ?? makeActivate(p.id, {
        toast: `${p.name} activated`,
        commandTitle: `Run ${p.name}`,
        sidebarTitle: p.name,
        sidebarBody: p.description,
        editorTitle: p.name
      }),
      deactivate: async (host) => {
        host.log('deactivate')
        host.ui.showToast(`${p.name} deactivated`)
      },
      onUnload: async (host) => {
        host.log('onUnload')
      },
      onSettingsChange: (settings, host) => {
        host.log(`settings updated: ${JSON.stringify(settings)}`)
      }
    }
    pluginManager.registerPlugin(manifest)
  }
}
