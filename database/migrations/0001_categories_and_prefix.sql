-- Migration 0001: table prefix + category taxonomy
--
-- - Renames the legacy unprefixed tables to the tft_ convention.
-- - Drops auth_tokens: auth switched to stateless JWT, so there is no
--   server-side token table to revoke or prune any more.
-- - Renames the auto-generated foreign key constraints to the
--   fk_<table>_<column> convention.
-- - Adds tft_categories and tft_app_categories (many-to-many), seeded with
--   the 18 categories agreed in the rebuild design proposal, and maps every
--   existing app to its category via app_key (not by numeric id, so this
--   migration is safe to run against any environment with the same keys).
-- - Leaves apps.badge / badge_class / badge_bg / badge_fg in place for now;
--   they are dropped in a later migration once the new system is verified
--   live (see the rebuild proposal's rollout plan).

SET FOREIGN_KEY_CHECKS = 0;

RENAME TABLE `users` TO `tft_users`;
RENAME TABLE `apps` TO `tft_apps`;
RENAME TABLE `articles` TO `tft_articles`;

DROP TABLE IF EXISTS `auth_tokens`;

ALTER TABLE `tft_apps` DROP FOREIGN KEY `apps_ibfk_1`;
ALTER TABLE `tft_apps`
  ADD CONSTRAINT `fk_tft_apps_author_id` FOREIGN KEY (`author_id`) REFERENCES `tft_users` (`id`) ON DELETE SET NULL;

ALTER TABLE `tft_articles` DROP FOREIGN KEY `articles_ibfk_1`;
ALTER TABLE `tft_articles`
  ADD CONSTRAINT `fk_tft_articles_author_id` FOREIGN KEY (`author_id`) REFERENCES `tft_users` (`id`) ON DELETE SET NULL;

CREATE TABLE `tft_categories` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `name`       VARCHAR(100) NOT NULL,
  `slug`       VARCHAR(100) NOT NULL,
  `colour_bg`  VARCHAR(20)  NOT NULL DEFAULT '#4B8BBE',
  `colour_fg`  VARCHAR(20)  NOT NULL DEFAULT '#FFFFFF',
  `sort_order` INT          NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_tft_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tft_app_categories` (
  `app_id`      INT NOT NULL,
  `category_id` INT NOT NULL,
  PRIMARY KEY (`app_id`, `category_id`),
  CONSTRAINT `fk_tft_app_categories_app_id` FOREIGN KEY (`app_id`) REFERENCES `tft_apps` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tft_app_categories_category_id` FOREIGN KEY (`category_id`) REFERENCES `tft_categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO `tft_categories` (`name`, `slug`, `colour_bg`, `colour_fg`, `sort_order`) VALUES
('Cybersecurity',      'cybersecurity',      '#e63946', '#ffffff', 10),
('Networking',         'networking',         '#c77dff', '#1a1a2e', 20),
('Project Management', 'project-management', '#ffd60a', '#1a1a2e', 30),
('Accessibility',      'accessibility',      '#118ab2', '#ffffff', 40),
('Coding',             'coding',             '#06d6a0', '#1a1a2e', 50),
('Cryptography',       'cryptography',       '#1a1a2e', '#a9dd15', 60),
('Hardware',           'hardware',           '#a8dadc', '#1a1a2e', 70),
('IT Support',         'it-support',         '#8d99ae', '#ffffff', 80),
('JavaScript',         'javascript',         '#f7b32b', '#1a1a2e', 90),
('Learning',           'learning',           '#9d4edd', '#ffffff', 100),
('ML',                 'ml',                 '#ef476f', '#ffffff', 110),
('Python',             'python',             '#4B8BBE', '#FFFF00', 120),
('Regex',              'regex',              '#2ec4b6', '#ffffff', 130),
('Revision',           'revision',           '#fb923c', '#1a1a2e', 140),
('SQL',                'sql',                '#219ebc', '#ffffff', 150),
('Terminal',           'terminal',           '#1a1a2e', '#74c69d', 160),
('Testing',            'testing',            '#ffc5d3', '#1a1a2e', 170),
('Web Dev',            'web-dev',            '#74c69d', '#1a1a2e', 180);

INSERT INTO `tft_app_categories` (`app_id`, `category_id`)
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'cybersecurity'
  WHERE a.app_key IN ('cir','cyberdefence','averysinbox','bp','cyberintro','totp')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'networking'
  WHERE a.app_key IN ('routing','cloudtools','packet','network','network-topologies')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'project-management'
  WHERE a.app_key IN ('kanban','kanban-sim','scrum-mastery','gantt','rca')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'accessibility'
  WHERE a.app_key IN ('access')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'coding'
  WHERE a.app_key IN ('namedoctor','functiondoctor','codeparadigms','oop','gitdoctor','flowchart')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'cryptography'
  WHERE a.app_key IN ('paint-key-exchange')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'hardware'
  WHERE a.app_key IN ('hardware-labeller','cpu','raid5','raidtypes')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'it-support'
  WHERE a.app_key IN ('servicedesk')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'javascript'
  WHERE a.app_key IN ('djjs')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'learning'
  WHERE a.app_key IN ('mwb')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'ml'
  WHERE a.app_key IN ('mlcars')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'python'
  WHERE a.app_key IN ('think2code','pythonplayground','dj','bughunt')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'regex'
  WHERE a.app_key IN ('regex-golf','macbeth-regex-explorer')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'revision'
  WHERE a.app_key IN ('aaq','gcse-prep','aibot','retrieval','quiz','u14revision')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'sql'
  WHERE a.app_key IN ('sqldetective','sqlsimulation')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'terminal'
  WHERE a.app_key IN ('bash')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'testing'
  WHERE a.app_key IN ('unittest')
UNION ALL
SELECT a.id, c.id FROM `tft_apps` a JOIN `tft_categories` c ON c.slug = 'web-dev'
  WHERE a.app_key IN ('cm-html','css','css-center','playground','elements','jsdemo','jsdemo2','mediaq','viewpoint','tables','htmlskillsassessor','elements2','react');
