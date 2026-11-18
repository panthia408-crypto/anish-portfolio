import Link from "next/link";
import { pieces } from "../../data/iv11";
import { site } from "../../data/site";
import Figure from "../ui/Figure";
import { ArrowLink } from "../ui/Links";
import Reveal from "../ui/Reveal";
import Section from "../ui/Section";

export default function Publication() {
  return (
    <Section id="publication" number="02" label="Publication" title="Printed in Industrial Vision">
      <div className="pieces">
        {pieces.map((piece, index) => (
          <Reveal key={piece.id} className="piece" index={index}>
            <article>
              <Link href={`/blog#${piece.id}`} className="piece__link">
                <Figure
                  className="piece__page"
                  src={piece.pages[0].src}
                  alt={piece.pages[0].alt}
                  width={piece.pages[0].width}
                  height={piece.pages[0].height}
                  ratio="210 / 297"
                  sizes="(min-width: 40rem) 17rem, 90vw"
                  animate="photo"
                />
                <p className="label piece__kind">{piece.kind}</p>
                <h3 className="piece__title">{piece.title}</h3>
              </Link>
              <p className="piece__summary">{piece.summary}</p>
              <p className="piece__credit mono">{piece.credit}</p>
            </article>
          </Reveal>
        ))}
        <div className="pieces__more">
          <ArrowLink href="/blog">All publications</ArrowLink>
          <ArrowLink href={site.magazinePdf.href} external>
            Industrial Vision Vol. 11, full issue (PDF, {site.magazinePdf.size})
          </ArrowLink>
        </div>
      </div>
    </Section>
  );
}
