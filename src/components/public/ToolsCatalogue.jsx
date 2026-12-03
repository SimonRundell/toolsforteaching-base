/**
 * Dedicated /tools catalogue page — single-select category chip filter,
 * debounced search, and server-side pagination, all synced to the URL so
 * results are linkable and bookmarkable (?category=python&q=foo&page=2).
 * @license CC BY-NC-SA 4.0
 */
import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import ToolCard from './ToolCard';
import ToolListRow from './ToolListRow';
import ToolFilterBar from './ToolFilterBar';
import MoreInfoModal from './MoreInfoModal';
import { useApps } from '../../hooks/useApps';

const PER_PAGE = 24;
const SEARCH_DEBOUNCE_MS = 350;

export default function ToolsCatalogue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selected, setSelected] = useState(null);

  const q           = searchParams.get('q') || '';
  const page        = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const selectedSlug = searchParams.get('category') || '';
  const view        = searchParams.get('view') === 'list' ? 'list' : 'cards';

  const setView = (next) => {
    setSearchParams(prev => {
      const merged = Object.fromEntries(prev);
      if (next === 'cards') delete merged.view; else merged.view = next;
      return merged;
    });
  };

  /** Merges `next` into the URL's search params; any key not explicitly
   *  re-sent as `page` resets pagination back to page 1. */
  const updateParams = (next) => {
    setSearchParams(prev => {
      const merged = Object.fromEntries(prev);
      Object.entries(next).forEach(([k, v]) => {
        if (v) merged[k] = v; else delete merged[k];
      });
      if (!('page' in next)) delete merged.page;
      return merged;
    });
  };

  // Local, immediately-responsive search input, debounced into the URL
  // (and from there into the API call) so typing doesn't fire a request
  // per keystroke.
  const [searchInput, setSearchInput] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== q) updateParams({ q: searchInput });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  /** Clicking the already-selected chip clears the filter; clicking any
   *  other chip replaces the selection — only one area at a time. */
  const toggleCategory = (slug) => {
    updateParams({ category: selectedSlug === slug ? '' : slug });
  };

  const apiParams = useMemo(() => {
    const p = { page, per_page: PER_PAGE };
    if (selectedSlug) p.category = selectedSlug;
    if (q.trim()) p.q = q.trim();
    return p;
  }, [selectedSlug, q, page]);

  const { apps, total, loading, error } = useApps(apiParams);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const isFiltered = Boolean(selectedSlug) || q.trim() !== '';

  return (
    <section className="tools-section">
      <div className="container">
        <div className="section-header section-header-with-actions">
          <div>
            <h2>All Tools</h2>
            <p>
              {loading ? 'Loading…' : `${total} tool${total === 1 ? '' : 's'}`}
              {' '}— filter by category or search by name.
            </p>
          </div>
          <div className="view-toggle" role="group" aria-label="Tools display">
            <button
              type="button"
              className={`view-toggle-btn${view === 'cards' ? ' active' : ''}`}
              aria-pressed={view === 'cards'}
              onClick={() => setView('cards')}
            >
              Cards
            </button>
            <button
              type="button"
              className={`view-toggle-btn${view === 'list' ? ' active' : ''}`}
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              List
            </button>
          </div>
        </div>

        <ToolFilterBar
          search={searchInput}
          onSearchChange={setSearchInput}
          selectedSlug={selectedSlug}
          onToggleCategory={toggleCategory}
        />

        {loading && <p className="loading-state">Loading tools…</p>}
        {error   && <p className="loading-state">Error: {error}</p>}
        {!loading && !error && apps.length === 0 && (
          <p className="empty-state">
            {isFiltered ? 'No tools match your search.' : 'No tools added yet.'}
          </p>
        )}
        {!loading && !error && apps.length > 0 && (
          view === 'list' ? (
            <div className="tools-list">
              {apps.map(app => (
                <ToolListRow key={app.id} app={app} onMoreInfo={setSelected} />
              ))}
            </div>
          ) : (
            <div className="tools-grid">
              {apps.map(app => (
                <ToolCard key={app.id} app={app} onMoreInfo={setSelected} />
              ))}
            </div>
          )
        )}

        {!loading && !error && totalPages > 1 && (
          <nav className="pagination" aria-label="Tool results pages">
            <button
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
            >
              ← Prev
            </button>
            <span className="pagination-status">Page {page} of {totalPages}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
            >
              Next →
            </button>
          </nav>
        )}
      </div>

      {selected && (
        <MoreInfoModal app={selected} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
