/**
 * Shared search box + category chip filter, used on both the home page's
 * featured preview and the full /tools catalogue so the two stay visually
 * and behaviourally identical.
 * @license CC BY-NC-SA 4.0
 */
import { useCategories } from '../../hooks/useCategories';

/**
 * @param {{
 *   search: string,
 *   onSearchChange: (value: string) => void,
 *   selectedSlug: string,
 *   onToggleCategory: (slug: string) => void,
 * }} props
 */
export default function ToolFilterBar({ search, onSearchChange, selectedSlug, onToggleCategory }) {
  const { categories } = useCategories();

  return (
    <>
      <div className="tools-filter-bar">
        <input
          type="search"
          placeholder="Search tools…"
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          aria-label="Search tools"
        />
      </div>

      <fieldset className="catalogue-chip-filter">
        <legend className="sr-only">Filter by category</legend>
        <div className="badge-presets">
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              title={cat.name}
              aria-pressed={selectedSlug === cat.slug}
              className={`badge-preset${selectedSlug === cat.slug ? ' selected' : ''}`}
              style={{ background: cat.colour_bg, color: cat.colour_fg }}
              onClick={() => onToggleCategory(cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
