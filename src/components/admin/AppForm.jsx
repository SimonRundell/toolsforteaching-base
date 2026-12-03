/**
 * Add / Edit app form used inside the admin panel.
 * Handles image upload via /api/upload.php.
 * @license CC BY-NC-SA 4.0
 */
import { useState, useRef, useEffect, useMemo } from 'react';
import client from '../../api/client';
import RichTextEditor from './RichTextEditor';
import { useCategories } from '../../hooks/useCategories';

const EMPTY = {
  app_key: '', title: '', description: '', image_path: '', image_alt: '',
  badge: '', badge_class: '', badge_bg: '', badge_fg: '',
  launch_url: '', github_url: '',
  more_info_title: 'MORE INFO', more_info_body: '', sort_order: 0, active: 1,
  author_id: 0,
  category_ids: [],
};

/**
 * @param {{ app: Object|null, onSave: Function, onCancel: Function }} props
 */
export default function AppForm({ app, onSave, onCancel }) {
  const [form,     setForm]     = useState(app
    ? { ...EMPTY, ...app, more_info_title: 'MORE INFO', category_ids: (app.categories ?? []).map(c => c.id) }
    : { ...EMPTY });
  const [error,    setError]    = useState('');
  const [saving,   setSaving]   = useState(false);
  const [uploading,setUploading]= useState(false);
  const [users,    setUsers]    = useState([]);
  const fileRef                 = useRef();
  const { categories } = useCategories();
  const selectedCategoryIds = useMemo(() => new Set(form.category_ids), [form.category_ids]);

  const toggleCategory = (id) => {
    setForm(f => ({
      ...f,
      category_ids: f.category_ids.includes(id)
        ? f.category_ids.filter(c => c !== id)
        : [...f.category_ids, id],
    }));
  };

  useEffect(() => {
    client.get('/admin_users.php').then(({ data }) => setUsers(data)).catch(() => {});
  }, []);

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await client.post('/upload.php', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      set('image_path', data.path.replace(/^\//, ''));
    } catch (err) {
      setError(err.response?.data?.error ?? 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      let saved;
      if (app?.id) {
        const { data } = await client.put(`/apps.php?id=${app.id}`, form);
        saved = data;
      } else {
        const { data } = await client.post('/apps.php', form);
        saved = data;
      }
      onSave(saved);
    } catch (err) {
      setError(err.response?.data?.error ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <div className="form-group">
          <label>App Key *</label>
          <input required value={form.app_key}
            onChange={e => set('app_key', e.target.value)}
            placeholder="e.g. think2code"
          />
          <p className="form-hint">Unique slug — lowercase, no spaces</p>
        </div>
        <div className="form-group">
          <label>Sort Order</label>
          <input type="number" value={form.sort_order}
            onChange={e => set('sort_order', parseInt(e.target.value) || 0)} />
        </div>
      </div>

      <div className="form-group">
        <label>Title *</label>
        <input required value={form.title} onChange={e => set('title', e.target.value)} />
      </div>

      <div className="form-group">
        <label>Author / Creator</label>
        <select value={form.author_id} onChange={e => set('author_id', parseInt(e.target.value))}>
          <option value={0}>— No author attributed —</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.username}</option>
          ))}
        </select>
        <p className="form-hint">Sets the Support link on the public card. Leave unset if the creator is not an admin user.</p>
      </div>

      <div className="form-group">
        <label>Description *</label>
        <textarea required rows={3} value={form.description}
          onChange={e => set('description', e.target.value)} />
      </div>

      <div className="form-group">
        <label>Badge</label>
        <select
          value={categories.find(c => c.name === form.badge)?.id ?? ''}
          onChange={e => {
            const cat = categories.find(c => c.id === parseInt(e.target.value));
            setForm(f => ({
              ...f,
              badge: cat ? cat.name : '',
              badge_bg: cat ? cat.colour_bg : '',
              badge_fg: cat ? cat.colour_fg : '',
            }));
          }}
        >
          <option value="">— No badge —</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
        <p className="form-hint">Badge text and colour come from the chosen category.</p>
      </div>

      {form.badge && (
        <div className="badge-preview-row">
          <span className="badge-preview-label">Preview:</span>
          <span className="tool-badge" style={{ background: form.badge_bg, color: form.badge_fg }}>
            {form.badge}
          </span>
        </div>
      )}

      <div className="form-group">
        <fieldset>
          <legend>Categories</legend>
          <div className="badge-presets">
            {categories.map(cat => {
              const selected = selectedCategoryIds.has(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  title={cat.name}
                  aria-pressed={selected}
                  className={`badge-preset${selected ? ' selected' : ''}`}
                  style={{ background: cat.colour_bg, color: cat.colour_fg }}
                  onClick={() => toggleCategory(cat.id)}
                >
                  {cat.name}
                </button>
              );
            })}
            {categories.length === 0 && (
              <p className="form-hint">No categories yet — add some in the Categories tab.</p>
            )}
          </div>
          <p className="form-hint">
            Click to toggle. These are the categories shown on the public tool card.
          </p>
        </fieldset>
      </div>

      <div className="form-group">
        <label>Screenshot Image</label>
        <div className="upload-area" onClick={() => fileRef.current?.click()}>
          {uploading ? 'Uploading…' : 'Click to upload image (JPG, PNG, WebP, GIF, SVG — max 5 MB)'}
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUpload} />
        </div>
        {form.image_path && (
          <img src={`/${form.image_path}`} alt="Preview" className="upload-preview" />
        )}
        <input style={{ marginTop: '8px' }} value={form.image_path}
          onChange={e => set('image_path', e.target.value)}
          placeholder="images/filename.jpg (or paste path)" />
      </div>

      <div className="form-group">
        <label>Image Alt Text</label>
        <input value={form.image_alt} onChange={e => set('image_alt', e.target.value)} />
      </div>

      <div className="form-group">
        <label>Launch URL</label>
        <input type="url" value={form.launch_url} onChange={e => set('launch_url', e.target.value)}
          placeholder="https://…" />
      </div>

      <div className="form-group">
        <label>GitHub URL</label>
        <input type="url" value={form.github_url} onChange={e => set('github_url', e.target.value)}
          placeholder="https://github.com/…" />
        <p className="form-hint">Leave blank if not on GitHub</p>
      </div>

      <div className="form-group">
        <label>More Info Body</label>
        <RichTextEditor
          value={form.more_info_body}
          onChange={val => set('more_info_body', val)}
        />
      </div>

      {app?.id && (
        <div className="form-group">
          <label className="toggle-label">
            <span className="toggle-text">Active (visible on public site)</span>
            <span className={`toggle-switch${form.active ? ' on' : ''}`}>
              <input type="checkbox" checked={!!form.active}
                onChange={e => set('active', e.target.checked ? 1 : 0)} />
              <span className="toggle-track"><span className="toggle-thumb" /></span>
            </span>
          </label>
        </div>
      )}

      {error && <div className="form-status error">{error}</div>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
          {saving ? 'Saving…' : (app?.id ? 'Save Changes' : 'Add Tool')}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
