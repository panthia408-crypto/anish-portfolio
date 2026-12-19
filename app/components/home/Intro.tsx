import Link from "next/link";
import type { CSSProperties } from "react";
import { certificates, roles } from "../../data/journey";
import { site } from "../../data/site";
import { events } from "../../data/soies-events";
import { ArrowLink } from "../ui/Links";
import CountUp from "./CountUp";
import ScrollWords from "./ScrollWords";

const stats = [
  { figure: <CountUp to={events.length} />, label: "Events led as President of SOIES Nepal", href: "/soies" },
  { figure: "11", label: "Industrial Vision volume, coordinated and designed", href: "/blog" },
  { figure: <CountUp to={roles.length} />, label: "Student roles, from club designer to president", href: "/journey" },
  { figure: <CountUp to={certificates.length} />, label: "Technical trainings, SolidWorks to ANSYS", href: "/journey" },
];

export default function Intro() {
  return (
    <section id="intro" className="intro" aria-label="Who I am">
      <div className="container grid">
        <p className="intro__label label">About</p>
        <div className="intro__body">
          <ScrollWords
            className="intro__text"
            text={`An Industrial Engineer from IOE Thapathali, trained to see every process as a *system.* Today that means the air, water and power inside buildings, at ${site.now.company}. Before this, I led SOIES Nepal, put a magazine into print, and defended a final-year project in renewable energy.`}
          />
          <ArrowLink href="/about" className="intro__more">
            More about me
          </ArrowLink>
        </div>
      </div>

      <div className="container">
        <ul className="intro__stats">
          {stats.map((stat, index) => (
            <li key={stat.label} data-animate="" style={{ "--i": index } as CSSProperties}>
              <Link href={stat.href} className="intro__stat">
                <span className="intro__figure">{stat.figure}</span>
                <span className="intro__stat-label">{stat.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
