/**
 * Site footer — licence precis plus a circular CC BY-NC-SA stamp (doing
 * real disclosure work, not just decoration).
 * @license CC BY-NC-SA 4.0
 */

/** Circular "CC BY-NC-SA 4.0" stamp, linking to the full licence text. */
function CCStamp() {
  return (
    <a
      href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
      target="_blank"
      rel="noopener noreferrer"
      className="cc-stamp"
      aria-label="Licensed under Creative Commons BY-NC-SA 4.0 — view the full licence terms"
    >
      <img src="/by-nc-sa.png" className="cc-logo" alt="" />
    </a>
  );
}

export default function Footer() {
  return (
    <footer>
      <div className="container footer-inner">
        <div className="footer-text">
          <p className="footer-tagline">Tools for Teaching</p>
          <p>
            Free classroom tools, created by Cybersecurity and Digital Technologies staff at the
            Exeter and North Devon Colleges Group.
          </p>
          <p className="footer-licence">
            Released under Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International —
            share and adapt with credit, for non-commercial use, under the same licence.{' '}
            <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">
              Full licence terms
            </a>.
          </p>
        </div>
        <CCStamp />
      </div>
    </footer>
  );
}
