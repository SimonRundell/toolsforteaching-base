/**
 * Admin "card" view of a tool — a compact visual preview plus the same
 * manage actions as the table row. Alternative to the Tools tab's table.
 * @license CC BY-NC-SA 4.0
 */

/**
 * @param {{
 *   app: Object,
 *   dragProps: Object,
 *   dragOver: boolean,
 *   deleting: boolean,
 *   onEdit: Function,
 *   onToggleActive: Function,
 *   onDeleteClick: Function,
 *   onDeleteConfirm: Function,
 *   onDeleteCancel: Function,
 * }} props
 */
export default function AdminToolCard({
  app, dragProps, dragOver,
  deleting, onEdit, onToggleActive, onDeleteClick, onDeleteConfirm, onDeleteCancel,
}) {
  return (
    <div
      className={`admin-tool-card${app.active ? '' : ' admin-tool-card--inactive'}${dragOver ? ' drag-over' : ''}`}
      {...dragProps}
    >
      <div className="admin-tool-card-media">
        <span className="admin-tool-card-handle" aria-hidden="true">⠿</span>
        {app.image_path ? (
          <img src={`/${app.image_path}`} alt="" />
        ) : (
          <div className="admin-tool-card-media-empty" />
        )}
        {app.badge && (
          <span
            className="tool-badge admin-tool-card-badge"
            style={app.badge_bg ? { background: app.badge_bg, color: app.badge_fg } : undefined}
          >
            {app.badge}
          </span>
        )}
      </div>

      <div className="admin-tool-card-body">
        <h3 className="admin-tool-card-title">{app.title}</h3>
        <p className="admin-tool-card-meta">
          Order {app.sort_order}
          {app.launch_url && (
            <> · <a href={app.launch_url} target="_blank" rel="noopener noreferrer">Launch ↗</a></>
          )}
        </p>

        <div className="admin-tool-card-actions">
          <button
            className={`btn btn-sm ${app.active ? 'btn-secondary' : 'btn-danger'}`}
            onClick={() => onToggleActive(app)}
            title={app.active ? 'Click to hide' : 'Click to show'}
          >
            {app.active ? '✓ Active' : '✗ Hidden'}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => onEdit(app)}>Edit</button>
          {deleting ? (
            <>
              <button className="btn btn-danger btn-sm" onClick={() => onDeleteConfirm(app.id)}>Confirm</button>
              <button className="btn btn-secondary btn-sm" onClick={onDeleteCancel}>Cancel</button>
            </>
          ) : (
            <button className="btn btn-danger btn-sm" onClick={() => onDeleteClick(app.id)}>Delete</button>
          )}
        </div>
      </div>
    </div>
  );
}
