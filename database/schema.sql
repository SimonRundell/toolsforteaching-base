-- ============================================================
-- Tools for Teaching - Database Schema
-- Creative Commons BY-NC-SA 4.0 - https://creativecommons.org/licenses/by-nc-sa/4.0/
--
-- This is the schema for a FRESH install. An existing database that
-- predates the tft_ table prefix / categories rework should instead run
-- the numbered files in database/migrations/ via `php database/migrate.php`
-- (which brings a legacy install to this same state without losing data).
-- ============================================================

CREATE DATABASE IF NOT EXISTS tft_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tft_db;

-- Admin users
CREATE TABLE IF NOT EXISTS tft_users (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  username          VARCHAR(100)  NOT NULL UNIQUE,
  email             VARCHAR(255)  NOT NULL,
  password_hash     VARCHAR(255)  NOT NULL,
  github_url_stub   VARCHAR(255)  NOT NULL DEFAULT '',  -- e.g. 'SimonRundell'
  buymeacoffee_url  VARCHAR(255)  NOT NULL DEFAULT '',  -- e.g. 'https://buymeacoffee.com/simonrundell'
  college_email     VARCHAR(255)  NOT NULL DEFAULT '',  -- e.g. institutional email
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Teaching tools / apps
CREATE TABLE IF NOT EXISTS tft_apps (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  app_key         VARCHAR(100)  NOT NULL UNIQUE,     -- slug, e.g. 'think2code'
  title           VARCHAR(255)  NOT NULL,
  description     TEXT          NOT NULL,
  image_path      VARCHAR(500)  NOT NULL DEFAULT '', -- relative path, e.g. 'images/foo.jpg'
  image_alt       VARCHAR(255)  NOT NULL DEFAULT '',
  badge           VARCHAR(100)  NOT NULL DEFAULT '', -- legacy free-text label, kept during the categories rollout
  badge_class     VARCHAR(100)  NOT NULL DEFAULT '', -- legacy CSS class, same transitional status
  badge_bg        VARCHAR(20)   NOT NULL DEFAULT '', -- legacy custom background #hex
  badge_fg        VARCHAR(20)   NOT NULL DEFAULT '', -- legacy custom text colour #hex
  launch_url      VARCHAR(500)  NOT NULL DEFAULT '',
  github_url      VARCHAR(500)  NOT NULL DEFAULT '', -- full URL (blank = not on GitHub)
  more_info_title VARCHAR(255)  NOT NULL DEFAULT '',
  more_info_body  LONGTEXT      NOT NULL,
  sort_order      INT           NOT NULL DEFAULT 0,
  author_id       INT           DEFAULT NULL,
  active          TINYINT(1)    NOT NULL DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tft_apps_author_id FOREIGN KEY (author_id) REFERENCES tft_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Articles (Medium / external links with stored metadata)
CREATE TABLE IF NOT EXISTS tft_articles (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  medium_url      VARCHAR(500)  NOT NULL DEFAULT '',
  title           VARCHAR(255)  NOT NULL,
  author_name     VARCHAR(255)  NOT NULL DEFAULT '',
  description     TEXT          NOT NULL,
  thumbnail_url   VARCHAR(500)  NOT NULL DEFAULT '',
  sort_order      INT           NOT NULL DEFAULT 0,
  author_id       INT           DEFAULT NULL,
  active          TINYINT(1)    NOT NULL DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tft_articles_author_id FOREIGN KEY (author_id) REFERENCES tft_users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Categories (managed taxonomy — replaces the old free-text `badge` field)
CREATE TABLE IF NOT EXISTS tft_categories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(100) NOT NULL,
  colour_bg   VARCHAR(20)  NOT NULL DEFAULT '#4B8BBE',
  colour_fg   VARCHAR(20)  NOT NULL DEFAULT '#FFFFFF',
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tft_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Many-to-many: an app can carry several categories
CREATE TABLE IF NOT EXISTS tft_app_categories (
  app_id      INT NOT NULL,
  category_id INT NOT NULL,
  PRIMARY KEY (app_id, category_id),
  CONSTRAINT fk_tft_app_categories_app_id      FOREIGN KEY (app_id)      REFERENCES tft_apps (id)       ON DELETE CASCADE,
  CONSTRAINT fk_tft_app_categories_category_id FOREIGN KEY (category_id) REFERENCES tft_categories (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Schema migration tracking (used by database/migrate.php)
CREATE TABLE IF NOT EXISTS tft_schema_migrations (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  migration  VARCHAR(191) NOT NULL UNIQUE,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Note: there is no auth_tokens table. Auth is stateless JWT (see
-- api/helpers.php jwtEncode/jwtDecode) — nothing server-side to store.
