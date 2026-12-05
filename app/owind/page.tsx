import type { Metadata } from "next";
import PageHeader from "../components/PageHeader";
import OwindTabs from "../components/owind/OwindTabs";
import Figure from "../components/ui/Figure";
import { ArrowLink } from "../components/ui/Links";
import StatStrip from "../components/ui/StatStrip";
import { owindProcess, owindStats } from "../data/owind";
import { research } from "../data/research";
import { pageMetadata } from "../lib/metadata";
import "../styles/pages.css";
import "./owind.css";

export const metadata: Metadata = pageMetadata({
  title: "O-Wind CFD study",
  description:
    "O-Wind final-year project: an omnidirectional wind turbine, its vent-ratio CFD study run in parallel on team laptops, and live results.",
  path: "/owind",
});

const fins = research.figures.find((figure) => figure.src?.includes("fixed"));

function About() {
  return (
    <section className="owind__panel" aria-labelledby="owind-about-title">
      <div className="grid owind-about">
        <div className="col-main owind-about__text">
          <h2 id="owind-about-title" className="owind__title">
            What we are testing
          </h2>
          <p>
            Wind in cities changes direction all the time. O-Wind has fixed vents that guide air from any direction onto
            spinning fins. The question for this study: <b>how big should the vent openings be?</b> We call it the{" "}
            <b>vent ratio</b> (VR): the gap on one side of a fin compared with the gap on the other side.
          </p>
        </div>
      </div>

      <StatStrip className="owind-about__stats" stats={owindStats} />

      <div className="grid owind-about">
        <div className="col-rail">
          <h2 className="label owind-about__label">How the study runs</h2>
        </div>
        <div className="col-main">
          <ol className="owind-process">
            {owindProcess.map((step, index) => (
              <li key={step}>
                <span className="owind-process__num mono">{String(index + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="owind-about__more">
            <ArrowLink href="/research">The full research write-up</ArrowLink>
          </p>
        </div>
      </div>

      <div className="owind-figures">
        <Figure
          number="01"
          plate="photo"
          src={research.hero.src}
          alt={research.hero.alt}
          width={research.hero.width}
          height={research.hero.height}
          caption={research.hero.caption}
          sizes="(min-width: 64rem) 36rem, 100vw"
        />
        {fins?.src && (
          <Figure
            number="02"
            plate="photo"
            src={fins.src}
            alt={fins.alt}
            width={fins.width}
            height={fins.height}
            caption={fins.caption}
            sizes="(min-width: 64rem) 36rem, 100vw"
          />
        )}
      </div>
    </section>
  );
}

export default function OwindPage() {
  return (
    <main id="main-content" className="page">
      <PageHeader
        crumb="O-Wind"
        title="O-Wind, the live CFD study"
        lede="A small wind turbine that catches wind from every direction. CAD in SolidWorks, airflow simulated in Ansys Fluent, run by the whole team in parallel."
      />
      <OwindTabs about={<About />} />
    </main>
  );
}
