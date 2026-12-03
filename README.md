# Tools for Teaching

A React + PHP + MySQL web application for showcasing and managing teaching tools and articles. Built for Further Education teachers to maintain a public-facing catalogue of tools, with a full-featured admin panel.

**Version:** 0.0.3000  
**License:** [CC BY-NC-SA 4.0](LICENSE)  
**Author:** Simon Rundell, Cybersecurity and Digital Technologies Department, Exeter and North Devon Colleges Group

---

## Features

- **Public site** — hero section, articles grid (Medium / external links), tools grid with launch links, GitHub links, and rich "More Info" modal
- **Admin panel** — CRUD for tools and articles, drag-and-drop reordering, badge colour customisation, admin user management, profile / password settings
- **Badge system** — 11 preset colour swatches or custom hex colour pickers per tool
- **Rich text editor** — Tiptap (ProseMirror) WYSIWYG for tool "More Info" bodies
- **Image upload** — server-side upload to `public/images/` with live preview in the form
- **Token auth** — stateless JWT (HS256) stored in `localStorage`; Apache-compatible passthrough
- **Managed categories** — tools can carry multiple categories from a shared, admin-managed taxonomy (replaces the old free-text badge field)

---

## Tech Stack

| Layer      | Technology                                          |
|------------|-----------------------------------------------------|
| Frontend   | React 19 · Vite 8 · React Router 7 · Tiptap 3      |
| HTTP       | Axios with auth-token request interceptor           |
| Backend    | PHP 8.3 · PDO · no framework                        |
| Database   | MySQL 8 / MariaDB 10.6+ · utf8mb4                   |
| Dev server | Laragon (Apache + PHP-FPM on `http://localhost`)    |

---

## Prerequisites

- **Node.js** 18 or later
- **PHP** 8.1 or later (8.3 recommended)
- **MySQL** 8 or **MariaDB** 10.6+
- **Apache** with `mod_rewrite` enabled (Laragon, XAMPP, or similar)
- A free [Web3Forms](https://web3forms.com) account for the contact form

---

## Quick Start

### 1 — Clone

```bash
git clone <repo-url> toolsforteaching
cd toolsforteaching
```

### 2 — Configure the backend

```bash
cp api/.example.config.json api/.config.json
```

Edit `api/.config.json` with your database credentials and Web3Forms key:

```json
{
  "db_host":            "localhost",
  "db_port":            3306,
  "db_name":            "tft_db",
  "db_user":            "YOUR_DB_USERNAME",
  "db_pass":            "YOUR_DB_PASSWORD",
  "db_charset":         "utf8mb4",
  "jwt_secret":         "a long random string — generate with: php -r \"echo bin2hex(random_bytes(32));\"",
  "token_expiry_hours": 24,
  "web3forms_key":      "YOUR_WEB3FORMS_ACCESS_KEY"
}
```

`jwt_secret` signs the auth tokens (HS256). Generate a fresh random value per environment — never reuse one across dev and production, and never commit it (`api/.config.json` is gitignored).

### 3 — Configure the frontend

```bash
cp public/.example.config.json public/.config.json
```

`public/.config.json` content (edit `web3formsKey`):

```json
{
  "apiBase":      "/api",
  "web3formsKey": "YOUR_WEB3FORMS_ACCESS_KEY"
}
```

During development, Vite proxies `/api` to `http://localhost`, so the same `apiBase` value works in both environments.

### 4 — Create the database

**Fresh install** (no existing data):

```bash
mysql -u root -p < database/schema.sql
```

Or run `database/schema.sql` in phpMyAdmin / HeidiSQL.

**Existing install** (upgrading a database that predates the `tft_` table
prefix and the categories rework): import your data as normal, then bring
the schema up to date without losing anything:

```bash
php database/migrate.php
```

This applies every file under `database/migrations/` not yet recorded as
applied (tracked in `tft_schema_migrations`), renaming tables to the `tft_`
prefix, dropping the now-unused `auth_tokens` table (auth is stateless JWT),
and adding the `tft_categories` / `tft_app_categories` tables.

### 5 — Create the initial admin user

With Laragon running and `api/` served at `http://localhost/api`, open in a browser once:

```
http://localhost/api/setup.php
```

Note the credentials shown, then **delete `api/setup.php`** immediately.

### 6 — (Optional) Load sample data

```bash
mysql -u root -p tft_db < database/seed.sql
```

### 7 — Install frontend dependencies

```bash
npm install
```

### 8 — Start the dev server

```bash
npm run dev
```

The app runs at **http://localhost:5174**. Admin panel is at `/admin`.

### 9 — Build for production

```bash
npm run build
```

Deploy `dist/` to the site root alongside the `api/` folder. Ensure the web server can write to `public/images/` for uploaded screenshots.

---

## Folder Structure

```
toolsforteaching/
├── api/                           PHP REST API
│   ├── .example.config.json       Config template — commit this
│   ├── .config.json               Live credentials — gitignored
│   ├── .htaccess                  Authorization header passthrough
│   ├── cors.php                   CORS headers + OPTIONS preflight — required first by every endpoint
│   ├── config.php                 Reads .config.json; defines constants; getDB()
│   ├── helpers.php                jsonResponse(), requireAuth(), getBody(), JWT encode/decode
│   ├── auth.php                   POST/GET/DELETE  login (issues JWT) / verify / logout
│   ├── apps.php                   GET/POST/PUT/DELETE/PATCH  tools CRUD + reorder; category filter + pagination
│   ├── categories.php             GET/POST/PUT/DELETE/PATCH  category taxonomy CRUD + reorder
│   ├── articles.php               GET/POST/PUT/DELETE/PATCH  articles CRUD + reorder
│   ├── users.php                  GET/PUT  own profile
│   ├── admin_users.php            GET/POST/DELETE  admin user management
│   ├── upload.php                 POST  image upload → public/images/
│   ├── setup.php                  One-time initial admin user creation (delete after use)
│   └── contact.php                POST  contact form relay via Web3Forms
│
├── database/
│   ├── schema.sql                 Full CREATE TABLE statements (fresh install)
│   ├── seed.sql                   Sample tools and articles (pre-dates the categories rework — stale)
│   ├── migrate.php                CLI migration runner — `php database/migrate.php`
│   └── migrations/                Numbered .sql files applied in order, tracked in tft_schema_migrations
│
├── public/
│   ├── .example.config.json       Frontend config template — commit this
│   ├── .config.json               Live frontend config — gitignored
│   └── images/                    Uploaded tool screenshots
│
├── src/
│   ├── api/
│   │   └── client.js              Axios instance; loadConfig(), getConfig()
│   ├── hooks/
│   │   ├── useAuth.js             Login / logout / token verification
│   │   ├── useApps.js             Fetch public apps list
│   │   ├── useArticles.js         Fetch public articles list
│   │   └── useDragSort.js         HTML5 drag-and-drop reorder hook
│   ├── components/
│   │   ├── layout/                Header, Hero, Footer
│   │   ├── public/                ToolCard, ToolsGrid, ArticleCard, ArticlesGrid,
│   │   │                          MoreInfoModal, ContactModal
│   │   └── admin/                 AdminLogin, AdminPanel, AppForm, ArticleForm,
│   │                              UserSettings, AdminUsers, RichTextEditor
│   ├── styles/
│   │   └── main.css               Single stylesheet
│   ├── App.jsx                    Route definitions (/ and /admin)
│   └── main.jsx                   Entry point — loads config then mounts React
│
├── .gitignore
├── vite.config.js
├── package.json
├── LICENSE
└── README.md
```

---

## API Reference

All endpoints live under `/api/`. Public `GET` endpoints return active records only; authenticated requests return all records (including inactive).

### Authentication — `auth.php`

| Method | Endpoint     | Auth | Description |
|--------|--------------|------|-------------|
| POST   | `/auth.php`  | No   | Login — body: `{username, password}` — returns `{token, expires_at, user}`, `token` a signed JWT |
| GET    | `/auth.php`  | Yes  | Verify token — returns `{user}` |
| DELETE | `/auth.php`  | Yes  | Logout — auth is stateless JWT, so this just confirms the token was valid; the client discards it |

### Tools — `apps.php`

| Method | Endpoint           | Auth | Description |
|--------|--------------------|------|-------------|
| GET    | `/apps.php`        | No*  | List tools. Optional query params: `category=<slug>[,<slug>...]` (matches ANY given category), `q=<text>` (searches title/description/more_info_body), `page`/`per_page` (omit both to get every match in one response — today's frontend does this; when both are given, the total match count is returned in the `X-Total-Count` header). Each tool carries a `categories` array of `{id, name, slug, colour_bg, colour_fg}`. |
| POST   | `/apps.php`        | Yes  | Create tool — accepts optional `category_ids: number[]` |
| PUT    | `/apps.php?id=X`   | Yes  | Update tool — `category_ids` replaces the tool's categories if the key is present at all; omit the key entirely to leave categories untouched |
| DELETE | `/apps.php?id=X`   | Yes  | Delete tool |
| PATCH  | `/apps.php`        | Yes  | Bulk reorder — body: `[{id, sort_order}, …]` |

### Categories — `categories.php`

| Method | Endpoint                | Auth | Description |
|--------|--------------------------|------|-------------|
| GET    | `/categories.php`        | No   | List categories, sorted |
| POST   | `/categories.php`        | Yes  | Create category — body: `{name, slug?, colour_bg?, colour_fg?, sort_order?}` (slug auto-generated from name if omitted) |
| PUT    | `/categories.php?id=X`   | Yes  | Update category |
| DELETE | `/categories.php?id=X`   | Yes  | Delete category — refused (409) while any tool still uses it |
| PATCH  | `/categories.php`        | Yes  | Bulk reorder — body: `[{id, sort_order}, …]` |

### Articles — `articles.php`

| Method | Endpoint               | Auth | Description |
|--------|------------------------|------|-------------|
| GET    | `/articles.php`        | No*  | List articles |
| POST   | `/articles.php`        | Yes  | Create article |
| PUT    | `/articles.php?id=X`   | Yes  | Update article |
| DELETE | `/articles.php?id=X`   | Yes  | Delete article |
| PATCH  | `/articles.php`        | Yes  | Bulk reorder — body: `[{id, sort_order}, …]` |

### User Profile — `users.php`

| Method | Endpoint     | Auth | Description |
|--------|--------------|------|-------------|
| GET    | `/users.php` | Yes  | Get own profile |
| PUT    | `/users.php` | Yes  | Update profile — email, stubs, optional password change |

### Admin Users — `admin_users.php`

| Method | Endpoint                  | Auth | Description |
|--------|---------------------------|------|-------------|
| GET    | `/admin_users.php`        | Yes  | List all admin users |
| POST   | `/admin_users.php`        | Yes  | Create admin user — body: `{username, email, password, …}` |
| DELETE | `/admin_users.php?id=X`   | Yes  | Delete user (cannot delete self — returns 403) |

### Image Upload — `upload.php`

| Method | Endpoint       | Auth | Description |
|--------|----------------|------|-------------|
| POST   | `/upload.php`  | Yes  | Multipart upload, field name `image`. Returns `{path}` |

### Contact — `contact.php`

| Method | Endpoint         | Auth | Description |
|--------|------------------|------|-------------|
| POST   | `/contact.php`   | No   | Relay contact form submission to Web3Forms |

---

## Database

Six tables, all prefixed `tft_`: `tft_users`, `tft_apps`, `tft_articles`,
`tft_categories`, `tft_app_categories` (many-to-many), `tft_schema_migrations`
(migration tracking). There is no token table — auth is stateless JWT. See
`database/schema.sql` for the full DDL.

`tft_apps` still carries the legacy `badge` / `badge_class` / `badge_bg` /
`badge_fg` columns alongside the new category relationships. They're kept
during the transition and will be dropped in a later migration once the
categories system is verified in production — see the rebuild design
proposal's rollout plan.

### Upgrading an existing install

See "Create the database → Existing install" above — run
`php database/migrate.php`.

---

## Development Notes

- **Auth header passthrough** — Apache / PHP-FPM strips `Authorization` headers in some configurations. The `api/.htaccess` includes a `RewriteRule` that copies it to `REDIRECT_HTTP_AUTHORIZATION`; `helpers.php` checks both.
- **JWT auth** — tokens are signed HS256 with `jwt_secret` from `.config.json`. `jwtDecode()` rejects anything not explicitly `alg: HS256` (never trusts the token's own header for that), verifies the signature with `hash_equals()`, and checks `exp`. There's no server-side token table, so a logout only discards the client's copy — a token stays technically valid, from the server's point of view, until its own expiry.
- **Config loading** — `public/.config.json` is fetched at runtime before React mounts (`main.jsx`), so `apiBase` is available to the Axios client from the first request.
- **Categories vs legacy badge fields** — `tft_apps` keeps its legacy `badge` / `badge_class` / `badge_bg` / `badge_fg` columns during the transition; the admin form and public filter still read/write them and haven't yet moved to the new `tft_categories` / `tft_app_categories` tables that `apps.php` and `categories.php` already expose. That frontend move is a later phase of the rebuild.
- **Rich text** — `more_info_body` stores HTML output by Tiptap. It is rendered via `dangerouslySetInnerHTML` in the More Info modal. The source is admin-controlled, so the XSS surface is limited to authenticated users.
- **Drag-and-drop** — uses native HTML5 drag events via the `useDragSort` hook. On drop, sort orders are updated optimistically in state and then persisted via `PATCH`.

---

## Changelog

### 0.0.3000 — 2026-12-01

#### Added
- **Managed category taxonomy** — `tft_categories` and `tft_app_categories` replace the free-text `badge` field as the source of truth for a tool's subject tags. A tool can now carry any number of categories. Seeded with 18 categories covering all 61 live tools, consolidating duplicate/near-duplicate badge text (e.g. `CYBER`/`CYBERSECURITY`, `Networks`/`Networking`, `Agile`/`Project Management`/`Design`/`Planning`, `Coding`/`Development`/`Theory`, `Web Dev`/`React`) per the rebuild design proposal.
- **`api/categories.php`** — full CRUD + reorder for the category taxonomy.
- **`api/apps.php` category & search filtering** — `?category=<slug>[,<slug>...]`, `?q=<text>`, and optional `?page=&per_page=` pagination (returns `X-Total-Count` header when paginated).
- **`database/migrate.php`** — a small, dependency-free migration runner (tracks applied files in `tft_schema_migrations`) replacing the previous one-off `.sql` patch pattern.
- **`database/migrations/0001_categories_and_prefix.sql`** — prefixes every table with `tft_`, drops `auth_tokens`, renames foreign keys to the `fk_<table>_<column>` convention, and adds the category tables + data.

#### Changed
- **Auth switched to stateless JWT** (HS256, signed with `jwt_secret` in `.config.json`) — replaces the `auth_tokens` bearer-token table. Logout no longer revokes anything server-side; it only tells the client to discard its token.
- **CORS extracted to `api/cors.php`**, required first by every endpoint, per project convention — previously inlined as a function in `helpers.php`.
- All tables renamed with a `tft_` prefix (`tft_users`, `tft_apps`, `tft_articles`).

#### Notes
- The admin form and public site still read/write the legacy `badge` / `badge_class` / `badge_bg` / `badge_fg` columns, which are kept on `tft_apps` during the transition — they aren't wired to the new category tables yet. That's a later phase of the rebuild.
- `database/seed.sql` predates this rework (unprefixed tables, no categories) and hasn't been updated — treat it as stale.

### 0.0.2233 — 2026-06-09

#### Added
- **Tool card filtering** — a filter bar now appears above the tools grid on the public site, offering a free-text search (matches against `title`, `description`, and `more_info_body`) and a badge-category dropdown (populated dynamically from the loaded tools, with an "All categories" default). Both filters compose: the badge narrows the set first, then the search query is applied. A "No tools match your search." message is shown when the combined filters return no results.

#### Changed
- **Badge text normalised to uppercase** — the Badge Text input in the admin form now forces uppercase as the user types. Both the `POST` (create) and `PUT` (update) handlers in `api/apps.php` wrap the incoming `badge` value in `strtoupper()` before storage. The eleven built-in colour presets in `AppForm.jsx` have been relabelled to uppercase for consistency. The public filter normalises badge values with `.toUpperCase()` defensively, so any pre-existing mixed-case records continue to group and filter correctly until they are re-saved.

#### Fixed
- **Card width on sparse filter results** — changed the tools and articles grid from `repeat(auto-fit, …)` to `repeat(auto-fill, …)`. `auto-fit` collapses empty tracks, causing a single result card to stretch full-width and its image to over-crop. `auto-fill` retains the ghost column tracks so every card stays at its normal column width regardless of how many results the filter returns.

---

## License

Released under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License](LICENSE).

You are free to share and adapt this work for non-commercial purposes, provided you give appropriate credit and distribute your contributions under the same licence.

© 2024–2025 Simon Rundell, Cybersecurity and Digital Technologies Department, Exeter and North Devon Colleges Group
