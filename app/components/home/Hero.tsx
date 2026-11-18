import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { events } from "../../data/soies-events";
import { site } from "../../data/site";
import Figure from "../ui/Figure";
import { ArrowLink, Button } from "../ui/Links";
import CountUp from "./CountUp";
import HeroBackdrop from "./HeroBackdrop";

const order = (index: number) => ({ "--t": index }) as CSSProperties;

/** The SOIES Nepal seal: it sweeps in like a clock hand, with a dashed orbit turning round it. */
function SoiesGlyph() {
  return (
    <span className="glyph glyph--soies" aria-hidden="true">
      <span className="glyph--soies__orbit" />
      <span className="glyph--soies__seal" />
    </span>
  );
}

/** The real cover of the issue, on top of a second page. */
function CoverGlyph() {
  return (
    <span className="glyph glyph--cover" aria-hidden="true">
      <Image src="/files/industrial-vision-vol11-cover.jpg" alt="" width={1800} height={2545} sizes="64px" />
    </span>
  );
}

/** Plan view of a spherical turbine: wind comes in from the left and four curved vents turn about the shaft. */
function TurbineGlyph() {
  return (
    <svg className="glyph glyph--turbine" viewBox="0 0 64 40" aria-hidden="true">
      <g className="glyph__wind">
        <line x1="0" y1="12" x2="17" y2="12" />
        <line x1="0" y1="20" x2="21" y2="20" />
        <line x1="0" y1="28" x2="17" y2="28" />
      </g>
      <circle className="glyph__shell" cx="42" cy="20" r="17" />
      <g className="glyph__rotor">
        <g className="glyph__boost">
          <path d="M42 20 Q37.9 8.7 50 6.1" />
          <path d="M42 20 Q53.3 15.9 55.9 28" />
          <path d="M42 20 Q46.1 31.3 34 33.9" />
          <path d="M42 20 Q30.7 24.1 28.1 12" />
        </g>
      </g>
      <circle className="glyph__hub" cx="42" cy="20" r="2.2" />
    </svg>
  );
}

/** Eight semesters: seven done, the eighth is now. */
function SemesterGlyph() {
  return (
    <span className="glyph glyph--semester" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <span key={index} className={index === 7 ? "is-now" : undefined} style={order(index)} />
      ))}
    </span>
  );
}

type Fact = { id: string; href: string; figure: ReactNode; label: string; glyph: ReactNode };

const facts: Fact[] = [
  {
    id: "events",
    href: "/soies",
    figure: <CountUp to={events.length} />,
    label: "events led as President, SOIES Nepal",
    glyph: <SoiesGlyph />,
  },
  {
    id: "magazine",
    href: "/blog",
    figure: "Vol. 11",
    label: "Industrial Vision, designed in InDesign",
    glyph: <CoverGlyph />,
  },
  {
    id: "research",
    href: "/research",
    figure: "FYP",
    label: "omnidirectional wind turbine research",
    glyph: <TurbineGlyph />,
  },
  {
    id: "semester",
    href: "/about",
    figure: "8th",
    label: "semester, B.E. Industrial Engineering",
    glyph: <SemesterGlyph />,
  },
];

export default function Hero() {
  return (
    <section className="hero-sheet" aria-labelledby="hero-title">
      <HeroBackdrop />
      <div className="container">
        <div className="hero-sheet__layout grid">
          <div className="hero-sheet__text">
            <p className="label hero-sheet__eyebrow">
              <span>Industrial Engineering Student</span>
              <span aria-hidden="true">|</span>
              <span>Aspiring HVAC/MEP Engineer</span>
            </p>
            <h1 id="hero-title" className="hero-sheet__name">
              {site.name.split(" ").map((word, index) => (
                <span key={word}>
                  {index > 0 && " "}
                  <span className="hero-sheet__word">
                    <span style={{ "--i": index } as CSSProperties}>{word}</span>
                  </span>
                </span>
              ))}
            </h1>
            <p className="hero-sheet__lede">
              I&apos;m Anish Panthi, a final-year Industrial Engineering student at IOE, Thapathali Campus. I&apos;m
              interested in engineering design, building systems, and practical engineering applications. Currently,
              I&apos;m learning <mark className="hero-sheet__mark">AutoCAD MEP</mark> and exploring HVAC system design
              while seeking a six-month internship opportunity in{" "}
              <mark className="hero-sheet__mark">HVAC or MEP engineering</mark>.
            </p>
            <p className="hero-sheet__status mono">
              <span className="hero-sheet__dot" aria-hidden="true" />
              <span>
                <span className="hero-sheet__now">Currently:</span> {site.status}
              </span>
            </p>
            <div className="hero-sheet__actions">
              <Button href="/about" glyph="→">
                About Me
              </Button>
              <ArrowLink href={site.cv.href} download>
                Download CV (PDF)
              </ArrowLink>
            </div>
          </div>

          <Figure
            className="hero-sheet__portrait"
            plate="photo"
            ratio="4 / 5"
            src="/images/anish-portrait.jpg"
            alt="Portrait of Anish Panthi wearing a dhaka topi and a navy blazer"
            width={1080}
            height={1080}
            sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 40vw, 52vw"
            objectPosition="50% 30%"
            eager
            number="01"
            caption="Anish Panthi"
          />
        </div>

        <ul className="hero-sheet__facts">
          {facts.map((fact) => (
            <li key={fact.id}>
              <Link href={fact.href} className={`hero-fact hero-fact--${fact.id}`}>
                <span className="hero-fact__glyph">{fact.glyph}</span>
                <span className="hero-fact__figure">{fact.figure}</span>
                <span className="hero-fact__label mono">{fact.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
