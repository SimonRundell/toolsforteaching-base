/**
 * Individual tool card — a category "flag" tag sits on the image (its
 * primary category), any further categories show as quiet chips under
 * the title, which carries a short gold underline accent.
 * @license CC BY-NC-SA 4.0
 */

/**
 * @param {{ app: Object, onMoreInfo: Function }} props
 */
export default function ToolCard({ app, onMoreInfo }) {
  const [primaryCategory, ...otherCategories] = app.categories ?? [];

  return (
    <article className="tool-card">
      <div className={`tool-card-media${app.image_path ? '' : ' tool-card-media--empty'}`}>
        {app.image_path && (
          <img
            src={`/${app.image_path}`}
            alt={app.image_alt || app.title}
            className="tool-card-image"
            loading="lazy"
          />
        )}
        {primaryCategory && (
          <span
            className="tool-card-tag"
            style={{ background: primaryCategory.colour_bg, color: primaryCategory.colour_fg }}
          >
            {primaryCategory.name}
          </span>
        )}
      </div>
      <div className="tool-card-content">
        <h3 className="tool-card-title">{app.title}</h3>
        {otherCategories.length > 0 && (
          <div className="tool-card-badges">
            {otherCategories.map(cat => (
              <span
                key={cat.id}
                className="tool-badge"
                style={{ background: cat.colour_bg, color: cat.colour_fg }}
              >
                {cat.name}
              </span>
            ))}
          </div>
        )}
        <p className="tool-card-description">{app.description}</p>
        <div className="tool-card-actions">
          <div className="tool-card-actions-left">
            {app.more_info_body && (
              <button
                className="more-info-btn"
                type="button"
                aria-label={`More info about ${app.title}`}
                onClick={() => onMoreInfo(app)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20Zm0 15a1 1 0 0 1-1-1v-4a1 1 0 0 1 2 0v4a1 1 0 0 1-1 1Zm0-9a1.25 1.25 0 1 1 0 2.5A1.25 1.25 0 0 1 12 8Z"/>
                </svg>
                More info
              </button>
            )}
            {app.github_url && (
              <a
                href={app.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                GitHub ↗
              </a>
            )}
          </div>
          <div className="tool-card-actions-right">
            {app.launch_url && (
              <a
                href={app.launch_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ink"
              >
                Launch ↗
              </a>
            )}
            {app.author_bmc && (
              <a
                href={app.author_bmc}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-bmc"
                aria-label="Support the author on Buy Me a Coffee"
              >
                ☕ Support
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
