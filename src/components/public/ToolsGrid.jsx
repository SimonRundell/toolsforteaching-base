/**
 * Home-page tools preview — search and category chip filter are
 * available here too, matching the full /tools catalogue. With no
 * filter active, it shows the first page of tools in sort order (the
 * "featured" set) with a link through to the full catalogue; the moment
 * a search or category filter is applied, it shows every matching tool
 * instead of the capped preview.
 * @license CC BY-NC-SA 4.0
 */
import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import ToolCard from './ToolCard';
import ToolFilterBar from './ToolFilterBar';
import MoreInfoModal from './MoreInfoModal';
import { useApps } from '../../hooks/useApps';

const FEATURED_COUNT = 8;
const SEARCH_DEBOUNCE_MS = 350;

export default function ToolsGrid() {
  const [selected, setSelected] = useState(null);
  const [selectedSlug, setSelectedSlug] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchInput]);

  const isFiltered = Boolean(selectedSlug) || search.trim() !== '';

  /** Clicking the already-selected chip clears the filter; clicking any
   *  other chip replaces the selection — only one area at a time. */
  const toggleCategory = (slug) => {
    setSelectedSlug(prev => (prev === slug ? '' : slug));
  };

  const apiParams = useMemo(() => {
    if (!isFiltered) {
      return { page: 1, per_page: FEATURED_COUNT };
    }
    const p = {};
    if (selectedSlug) p.category = selectedSlug;
    if (search.trim()) p.q = search.trim();
    return p;
  }, [isFiltered, selectedSlug, search]);

  const { apps, total, loading, error } = useApps(apiParams);

  const heading = isFiltered ? 'Tools' : 'Featured Tools';
  const countLabel = loading ? 'Loading…' : `${total} tool${total === 1 ? '' : 's'}`;
  const subtext = isFiltered
    ? `${countLabel} — clear the filter to see the featured picks.`
    : "A sample of what's on offer — browse the full catalogue for everything.";
  const emptyLabel = isFiltered ? 'No tools match your search.' : 'No tools added yet.';
  const browseAllLabel = total > FEATURED_COUNT ? `Browse All Tools (${total}) →` : 'Browse All Tools →';

  return (
    <section id="tools" className="tools-section">
      <div className="container">
        <div className="section-header">
          <h2>{heading}</h2>
          <p>{subtext}</p>
        </div>

        <ToolFilterBar
          search={searchInput}
          onSearchChange={setSearchInput}
          selectedSlug={selectedSlug}
          onToggleCategory={toggleCategory}
        />

        <div className="tools-grid">
          {loading && <p className="loading-state">Loading tools…</p>}
          {error   && <p className="loading-state">Error: {error}</p>}
          {!loading && !error && apps.length === 0 && (
            <p className="empty-state">{emptyLabel}</p>
          )}
          {apps.map(app => (
            <ToolCard key={app.id} app={app} onMoreInfo={setSelected} />
          ))}
        </div>

        {!loading && !error && !isFiltered && total > 0 && (
          <div className="tools-browse-all">
            <Link to="/tools" className="btn btn-primary">{browseAllLabel}</Link>
          </div>
        )}
      </div>

      {selected && (
        <MoreInfoModal app={selected} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
