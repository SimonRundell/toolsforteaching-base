/**
 * Hero section — flat gold band, a two-column layout (statement headline
 * + stat card on the left, a framed splash image on the right), and a
 * stacked value-list in place of the old paragraph-only "why us" blurb.
 * @license CC BY-NC-SA 4.0
 */
import { Link } from 'react-router-dom';
import { useApps } from '../../hooks/useApps';
import { useCategories } from '../../hooks/useCategories';

/** @param {{ onContactClick: Function }} props */
export default function Hero({ onContactClick }) {
  const { total } = useApps({ page: 1, per_page: 1 });
  const { categories } = useCategories();

  return (
    <section className="hero">
      <div className="container">
        <div className="hero-content">
          <div className="hero-grid">
            <div>
              <h1>Classroom-ready tools, built by teachers who still teach.</h1>

              {total > 0 && (
                <div className="hero-stat-card">
                  <span><strong>{total}</strong> tools</span>
                  <span className="hero-stat-sep">·</span>
                  <span><strong>{categories.length}</strong> categories</span>
                  <span className="hero-stat-sep">·</span>
                  <span><strong>£0</strong>, always</span>
                </div>
              )}

              <p>
                A growing collection of free, browser-based tools for NCFE, BTEC and T-Level
                Computing and Cybersecurity classrooms — created by staff at the{' '}
                <a target="_blank" href="https://exe-coll.ac.uk/endc/" rel="noopener noreferrer">
                  Exeter and North Devon Colleges Group
                </a>.
              </p>

              <div className="hero-actions">
                <Link to="/tools" className="btn btn-ink">Browse Tools →</Link>
                <button className="btn btn-secondary" type="button" onClick={onContactClick}>
                  Contact Us
                </button>
              </div>
            </div>

            <div className="hero-image-frame">
              <img src="/splash.png" alt="Tools for Teaching" />
            </div>
          </div>

          <div className="value-list">
            <div className="value-list-item">
              <strong>Free.</strong>
              <span>No fees, no catches, no account required</span>
            </div>
            <div className="value-list-item">
              <strong>No sign-up.</strong>
              <span>Open a tool and start teaching with it</span>
            </div>
            <div className="value-list-item">
              <strong>Classroom-ready.</strong>
              <span>Built for NCFE, BTEC and T-Level lessons</span>
            </div>
            <div className="value-list-item">
              <strong>Open source.</strong>
              <span>Code on GitHub, CC BY-NC-SA licensed</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
