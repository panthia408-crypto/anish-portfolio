import Image from "next/image";
import Link from "next/link";
import { magazine, pieces } from "../../data/iv11";
import { site } from "../../data/site";
import { ArrowLink } from "../ui/Links";
import Parallax from "../ui/Parallax";
import Section from "../ui/Section";

/** The issue: its cover, large, and the two pieces in it that are mine. */
export default function Publication() {
  return (
    <Section
      id="publication"
      number="04"
      label="Publication"
      title={
        <>
          Printed, bound, <em>in hand</em>
        </>
      }
      className="section--publication"
    >
      <div className="pub">
        <Link href="/blog" className="pub__cover" aria-label="Read my pieces in Industrial Vision Vol. 11">
          <span className="pub__frame" data-animate="photo">
            <Parallax speed={0.05}>
              <Image
                src="/files/industrial-vision-vol11-cover.jpg"
                alt=""
                width={1800}
                height={2545}
                sizes="(min-width: 64rem) 34vw, 90vw"
              />
            </Parallax>
          </span>
          <span className="pub__meta mono">
            <span>Industrial Vision, Vol. 11</span>
            <span>
              {magazine.year} · ISSN {magazine.issn}
            </span>
          </span>
        </Link>

        <div className="pub__text">
          <p className="pub__lede" data-animate="">
            I coordinated the team behind <em>Industrial Vision Vol. 11</em>, learned InDesign, and designed the whole
            issue through to print-ready files. Two pieces in it are mine.
          </p>

          <ul className="pub__pieces">
            {pieces.map((piece) => (
              <li key={piece.id} data-animate="">
                <Link href={`/blog#${piece.id}`} className="pub__piece">
                  <span className="label">{piece.kind}</span>
                  <span className="pub__piece-title">{piece.subtitle ?? piece.title}</span>
                  <span className="pub__piece-summary">{piece.summary}</span>
                  <span className="pub__piece-credit mono">{piece.credit}</span>
                  <span className="pub__piece-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="pub__more">
            <ArrowLink href="/blog">All publications</ArrowLink>
            <ArrowLink href={site.magazinePdf.href} external>
              Full issue (PDF, {site.magazinePdf.size})
            </ArrowLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
