import Link from "next/link";
import { site, socials } from "../data/site";
import LocalTime from "./ui/LocalTime";

const index = [
  { href: "/projects", label: "Work" },
  { href: "/blog", label: "Publication" },
  { href: "/about", label: "About" },
  { href: "/journey", label: "Timeline" },
  { href: "/soies", label: "SOIES Nepal" },
  { href: "/learning", label: "MEP notes" },
  { href: "/research", label: "Final-year project" },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer is-dark">
      <div className="container">
        <div className="site-footer__top">
          <p className="site-footer__line">
            Industrial Engineer, now in <em>MEP design</em> at {site.now.company}. Based in Kathmandu.
          </p>

          <nav className="site-footer__col" aria-label="Footer">
            <p className="label">Pages</p>
            <ul>
              {index.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-footer__col">
            <p className="label">Elsewhere</p>
            <ul>
              {socials.map((social) => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="noopener noreferrer">
                    {social.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
              <li>
                <a href={site.cv.href} download>
                  CV (PDF)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p className="site-footer__mark" aria-hidden="true">
          Anish <em>Panthi</em>
        </p>

        <div className="site-footer__base">
          <span>© 2026 {site.name}</span>
          <LocalTime className="site-footer__time" prefix="Kathmandu" />
          <a href="#main-content" className="site-footer__top-link">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
