import type { Metadata } from "next";
import PageHeader from "../components/PageHeader";
import Figure from "../components/ui/Figure";
import { ArrowLink } from "../components/ui/Links";
import SpecList from "../components/ui/SpecList";
import { momentByFile } from "../data/moments";
import { research } from "../data/research";
import { pageMetadata } from "../lib/metadata";
import "../styles/pages.css";

export const metadata: Metadata = pageMetadata({
  title: "O-Wind, final-year project",
  description:
    "O-Wind, Anish Panthi's final-year project: how the vent area and vent ratio of an omnidirectional wind turbine change its torque and power. Designed in SolidWorks, simulated in Ansys Fluent, defended.",
  path: "/research",
});

// The O-Wind study on one short page. The longer write-up components (components/research, sections/ResearchBody)
// are kept in the repo but no longer shown.
const photos = [
  momentByFile("defended final year project.jpg"),
  momentByFile("Presenting for research grant of O wind turbine at.jpg"),
].filter((photo) => photo !== undefined);

export default function ResearchPage() {
  return (
    <main id="main-content" className="page">
      <PageHeader crumb="O-Wind" title="O-Wind, my final-year project" lede={research.summary} />

      <div className="container fyp grid">
        <aside className="col-rail fyp__rail">
          <SpecList items={research.specs} />
        </aside>

        <div className="col-main fyp__main">
          <Figure
            src={research.hero.src}
            alt={research.hero.alt}
            width={research.hero.width}
            height={research.hero.height}
            ratio={`${research.hero.width} / ${research.hero.height}`}
            plate="photo"
            number="01"
            caption={research.hero.caption}
            sizes="(min-width: 64rem) 60vw, 100vw"
            animate="photo"
          />

          <div className="prose fyp__question">
            <p className="label">The question</p>
            {research.question.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>

          <div className="fyp__photos">
            {photos.map((photo, index) => (
              <Figure
                key={photo.src}
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                ratio="4 / 3"
                objectPosition={photo.position}
                number={String(index + 2).padStart(2, "0")}
                caption={photo.caption}
                sizes="(min-width: 64rem) 30vw, 100vw"
                animate="photo"
              />
            ))}
          </div>

          <ArrowLink href="/projects">Back to all work</ArrowLink>
        </div>
      </div>
    </main>
  );
}
