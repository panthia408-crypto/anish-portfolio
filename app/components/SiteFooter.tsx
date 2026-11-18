import Link from "next/link";
import { brandPaths } from "../data/brandIcons";
import { site, socials } from "../data/site";
import { isPlaceholder } from "./ui/Placeholder";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__inner">
          <div className="site-footer__col">
            <p className="site-footer__name">{site.name}</p>
            <p>
              {site.campus}, {site.city}
            </p>
          </div>
  
          <div className="site-footer__col site-footer__elsewhere">
          <ul className="site-footer__icons" aria-label="Elsewhere">
            {!isPlaceholder(site.email) && (
              <li>
                <a href={`mailto:${site.email}`} className="site-footer__icon" aria-label="Email" title="Email">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="site-footer__mail">
                    <rect x="2.5" y="5" width="19" height="14" rx="1.5" />
                    <path d="M3 6l9 7 9-7" />
                  </svg>
                </a>
              </li>
            )}
            {socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="site-footer__icon"
                  aria-label={`${social.label} (opens in a new tab)`}
                  title={social.label}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={brandPaths[social.label]} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
          <ul className="site-footer__links" aria-label="More">
            <li>
              <a href={site.cv.href} download>
                CV (PDF, {site.cv.size})
              </a>
            </li>
            <li>
              <Link href="/journey">Full timeline</Link>
            </li>
            <li>
              <Link href="/soies">SOIES record</Link>
            </li>
          </ul>
          </div>
  
          <div className="site-footer__col">
            <p>© 2026 {site.name}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
