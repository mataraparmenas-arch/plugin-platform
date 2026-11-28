import type { PluginManifest, Permission } from '../types/plugin'
import { PERMISSION_LABELS, PERMISSION_DESCRIPTIONS } from '../types/plugin'
import { PluginIcon } from './PluginCard'

interface Props {
  plugin: PluginManifest
  onAllow: (granted: Permission[]) => void
  onDeny: () => void
}

const PERM_ICONS: Record<Permission, string> = {
  'read-notes': '📖', 'write-files': '✎', 'network': '🌐', 'clipboard': '📋', 'execute-code': '▶', 'vault-access': '🗄', 'system': '⚙'
}

export default function PermissionModal({ plugin, onAllow, onDeny }: Props) {
  if (plugin.permissions.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onDeny}>
        <div className="bg-card border border-line rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3 mb-4">
            <PluginIcon icon={plugin.icon} color={plugin.color} />
            <div>
              <h3 className="font-bold text-white">Install {plugin.name}?</h3>
              <p className="text-sm text-muted">This plugin requests no special permissions.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => onAllow([])} className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent2 text-white font-semibold">Allow & Install</button>
            <button onClick={onDeny} className="flex-1 py-2.5 rounded-xl bg-card2 border border-line text-white font-semibold">Cancel</button>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onDeny}>
      <div className="bg-card border border-line rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-1">
          <PluginIcon icon={plugin.icon} color={plugin.color} />
          <div>
            <h3 className="font-bold text-white">Install {plugin.name}?</h3>
            <p className="text-sm text-muted">This plugin wants:</p>
          </div>
        </div>
        <div className="space-y-2 my-4">
          {plugin.permissions.map((p) => (
            <div key={p} className="flex items-center gap-3 bg-card2 border border-line rounded-xl px-3 py-2.5">
              <span className="text-lg">{PERM_ICONS[p]}</span>
              <div>
                <p className="text-sm font-semibold text-white">{PERMISSION_LABELS[p]}</p>
                <p className="text-xs text-muted">{PERMISSION_DESCRIPTIONS[p]}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted mb-4">If you deny, the plugin will stay disabled and cannot access the vault. Plugins run in a sandbox and can only use the Host API.</p>
        <div className="flex gap-3">
          <button onClick={() => onAllow(plugin.permissions)} className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent2 text-white font-semibold">Allow & Install</button>
          <button onClick={onDeny} className="flex-1 py-2.5 rounded-xl bg-card2 border border-line text-white font-semibold">Deny</button>
        </div>
      </div>
    </div>
  )
}
