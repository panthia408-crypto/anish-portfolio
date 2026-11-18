import type { ReactNode } from "react";
import { research } from "../../data/research";
import { site } from "../../data/site";
import { DiffuserGlyph, Pipeline, ScrollRotor, TorqueSign } from "../research/ResearchParts";
import VentRatio from "../research/VentRatio";
import Figure from "../ui/Figure";
import Reveal, { stagger } from "../ui/Reveal";
import SpecList from "../ui/SpecList";

function Block({ title, paragraphs, children }: { title: string; paragraphs: string[]; children?: ReactNode }) {
  return (
    <section className="rblock">
      <Reveal className="rblock__text">
        <h2 className="rblock__title">{title}</h2>
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Reveal>
      {children}
    </section>
  );
}

/** The research write-up under the hero: a sticky facts rail and the story, each part with its own figure. */
export default function ResearchBody() {
  return (
    <>
      <div className="container rfig-hero">
        <Figure
          className="rfig"
          number="01"
          plate="photo"
          ratio="16 / 9"
          src={research.hero.src}
          alt={research.hero.alt}
          width={research.hero.width}
          height={research.hero.height}
          caption={research.hero.caption}
          objectPosition="50% 40%"
          eager
          sizes="(min-width: 75rem) 75rem, 100vw"
        />
      </div>

      <div className="research grid container">
        <aside className="research__rail col-rail">
          <ScrollRotor />
          <SpecList items={research.specs} animate />
        </aside>

        <div className="research__main col-main">
          <Block title="The question" paragraphs={research.question}>
            <VentRatio />
          </Block>

          <Block title="What I do" paragraphs={research.role}>
            <Pipeline />
          </Block>

          <Block title="Where it stands" paragraphs={research.status}>
            <div className="rstand">
              <TorqueSign />
              <div className="rstand__causes" data-animate="">
                <p className="label">Two likely causes</p>
                <ol>
                  {research.causes.map((cause, index) => (
                    <li key={cause}>
                      <span className="mono">{String(index + 1).padStart(2, "0")}</span>
                      {cause}
                    </li>
                  ))}
                </ol>
                <p className="rstand__next mono">→ these shape the vent study</p>
              </div>
            </div>
          </Block>

          <section className="rblock">
            <Reveal>
              <h2 className="rblock__title">{research.figuresTitle}</h2>
            </Reveal>
            <div className="rslots">
              {research.figures.map((figure, index) => (
                <div key={figure.caption} style={stagger(index)} data-animate="">
                  <Figure
                    number={String(index + 5).padStart(2, "0")}
                    ratio="1 / 1"
                    plate="photo"
                    animate="photo"
                    src={figure.src}
                    width={figure.width}
                    height={figure.height}
                    alt={figure.alt}
                    placeholder={figure.src ? undefined : figure.placeholder}
                    caption={figure.caption}
                    sizes="(min-width: 64rem) 18rem, 100vw"
                  />
                </div>
              ))}
            </div>
          </section>

          <Reveal className="rhvac">
            <DiffuserGlyph />
            <div>
              <p className="label rhvac__label">Why it matters for HVAC</p>
              <p className="rhvac__text">{research.hvac}</p>
            </div>
          </Reveal>
        </div>
      </div>

      <div className="container">
        <a className="rcta" href={`mailto:${site.email}`}>
          <span className="rcta__title">Hiring an HVAC or MEP intern?</span>
          <span className="rcta__mail mono">
            {site.email} <span aria-hidden="true">→</span>
          </span>
        </a>
      </div>
    </>
  );
}
