/**
 * Compact single-row representation of a tool for the catalogue's List
 * view — thumbnail, title, primary category, and one action (Launch,
 * falling back to More Info). Alternative to the richer ToolCard.
 * @license CC BY-NC-SA 4.0
 */

/**
 * @param {{ app: Object, onMoreInfo: Function }} props
 */
export default function ToolListRow({ app, onMoreInfo }) {
  const [primaryCategory] = app.categories ?? [];

  return (
    <div className="tool-list-row">
      {app.image_path ? (
        <img
          src={`/${app.image_path}`}
          alt=""
          className="tool-list-thumb"
          loading="lazy"
        />
      ) : (
        <div className="tool-list-thumb tool-list-thumb--empty" aria-hidden="true" />
      )}

      <h3 className="tool-list-title">{app.title}</h3>

      {primaryCategory && (
        <span
          className="tool-badge tool-list-tag"
          style={{ background: primaryCategory.colour_bg, color: primaryCategory.colour_fg }}
        >
          {primaryCategory.name}
        </span>
      )}

      <div className="tool-list-action">
        {app.launch_url ? (
          <a
            href={app.launch_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ink btn-sm"
          >
            Launch ↗
          </a>
        ) : app.more_info_body ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onMoreInfo(app)}
          >
            More Info
          </button>
        ) : null}
      </div>
    </div>
  );
}
