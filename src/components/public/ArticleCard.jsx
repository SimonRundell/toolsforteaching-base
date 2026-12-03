/**
 * Article card — a distinct, image-free editorial treatment (byline,
 * headline, excerpt) rather than a reskin of the tool card, since these
 * are off-site reading links, not launchable apps.
 * @license CC BY-NC-SA 4.0
 */

/**
 * @param {{ article: Object }} props
 */
export default function ArticleCard({ article }) {
  return (
    <article className="article-card">
      <div className="article-card-accent" aria-hidden="true" />
      <div className="article-card-content">
        <p className="article-card-byline">
          {article.author_name ? `${article.author_name} · ` : ''}On Medium
        </p>
        <h3 className="article-card-title">{article.title}</h3>
        {article.description && (
          <p className="article-card-excerpt">{article.description}</p>
        )}
        {article.medium_url && (
          <a
            href={article.medium_url}
            target="_blank"
            rel="noopener noreferrer"
            className="article-card-link"
          >
            Read the piece ↗
          </a>
        )}
      </div>
    </article>
  );
}
