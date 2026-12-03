/**
 * Categories tab — CRUD + drag-and-drop reorder for the managed category
 * taxonomy that replaces the old free-text badge field.
 * @license CC BY-NC-SA 4.0
 */
import { useState, useCallback } from 'react';
import client from '../../api/client';
import { useCategories } from '../../hooks/useCategories';
import { useDragSort } from '../../hooks/useDragSort';

const EMPTY = { name: '', slug: '', colour_bg: '#4B8BBE', colour_fg: '#FFFFFF' };

/**
 * Add/edit form for a single category.
 * @param {{ category: Object|null, onSave: Function, onCancel: Function }} props
 */
function CategoryForm({ category, onSave, onCancel }) {
  const [form,    setForm]    = useState(category ? { ...EMPTY, ...category } : { ...EMPTY });
  const [error,   setError]   = useState('');
  const [saving,  setSaving]  = useState(false);

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = category?.id
        ? await client.put(`/categories.php?id=${category.id}`, form)
        : await client.post('/categories.php', form);
      onSave(data);
    } catch (err) {
      setError(err.response?.data?.error ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label>Name *</label>
        <input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Cybersecurity" />
      </div>

      <div className="form-group">
        <label>Slug</label>
        <input value={form.slug} onChange={e => set('slug', e.target.value)} placeholder="auto-generated from name if left blank" />
        <p className="form-hint">Used in filter URLs — lowercase, hyphenated. Leave blank to generate from the name.</p>
      </div>

      <div className="form-group">
        <label>Colour</label>
        <div className="badge-preview-row">
          <span className="badge-preview-label">Preview:</span>
          <span className="tool-badge" style={{ background: form.colour_bg, color: form.colour_fg }}>
            {form.name || 'Category'}
          </span>
        </div>
        <div className="badge-color-row">
          <div className="badge-color-picker">
            <label htmlFor="cat-colour-bg">BG</label>
            <input id="cat-colour-bg" type="color" value={form.colour_bg} onChange={e => set('colour_bg', e.target.value)} />
          </div>
          <div className="badge-color-picker">
            <label htmlFor="cat-colour-fg">Text</label>
            <input id="cat-colour-fg" type="color" value={form.colour_fg} onChange={e => set('colour_fg', e.target.value)} />
          </div>
        </div>
      </div>

      {error && <div className="form-status error">{error}</div>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : (category?.id ? 'Save Changes' : 'Add Category')}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function CategoriesManager() {
  const { categories, setCategories, loading, reload } = useCategories();
  const [editing,       setEditing]       = useState(null); // null | false | Object
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { id, error? }

  const reorder = useCallback(async (reordered) => {
    const ordered = reordered.map((c, i) => ({ ...c, sort_order: i + 1 }));
    setCategories(ordered);
    try { await client.patch('/categories.php', ordered.map(({ id, sort_order }) => ({ id, sort_order }))); } catch {}
  }, [setCategories]);

  const drag = useDragSort(categories, reorder);

  const handleDelete = async (id) => {
    try {
      await client.delete(`/categories.php?id=${id}`);
      setDeleteConfirm(null);
      reload();
    } catch (err) {
      setDeleteConfirm({ id, error: err.response?.data?.error ?? 'Delete failed' });
    }
  };

  return (
    <>
      {editing !== null ? (
        <>
          <div className="admin-section-header">
            <h2>{editing ? `Edit: ${editing.name}` : 'Add New Category'}</h2>
          </div>
          <CategoryForm
            category={editing || null}
            onSave={() => { setEditing(null); reload(); }}
            onCancel={() => setEditing(null)}
          />
        </>
      ) : (
        <>
          <div className="admin-section-header">
            <h2>Categories ({categories.length})</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setEditing(false)}>
              + Add Category
            </button>
          </div>
          {loading ? (
            <p className="loading-state">Loading…</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 28 }}></th>
                    <th>Preview</th>
                    <th>Slug</th>
                    <th style={{ width: 60 }}>Order</th>
                    <th style={{ width: 200 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat, i) => (
                    <tr
                      key={cat.id}
                      className={drag.overIdx === i ? 'drag-over' : ''}
                      {...drag.dragProps(i)}
                    >
                      <td className="drag-handle">⠿</td>
                      <td>
                        <span className="tool-badge" style={{ background: cat.colour_bg, color: cat.colour_fg }}>
                          {cat.name}
                        </span>
                      </td>
                      <td><code>{cat.slug}</code></td>
                      <td>{cat.sort_order}</td>
                      <td>
                        <div className="admin-table-actions">
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditing(cat)}>
                            Edit
                          </button>
                          {deleteConfirm?.id === cat.id ? (
                            <>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat.id)}>
                                Confirm
                              </button>
                              <button className="btn btn-secondary btn-sm" onClick={() => setDeleteConfirm(null)}>
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm({ id: cat.id })}>
                              Delete
                            </button>
                          )}
                        </div>
                        {deleteConfirm?.id === cat.id && deleteConfirm.error && (
                          <p className="form-hint" style={{ color: 'var(--red)', marginTop: 6 }}>
                            {deleteConfirm.error}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      No categories yet — click Add Category to get started.
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
