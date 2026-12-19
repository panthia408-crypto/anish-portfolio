import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "../components/PageHeader";
import Toolbox from "../components/tools/Toolbox";
import { ArrowLink, Button } from "../components/ui/Links";
import { pageMetadata } from "../lib/metadata";
import "../styles/pages.css";
import "../styles/lab.css";

export const metadata: Metadata = pageMetadata({
  title: "HVAC tools",
  description: "Free HVAC design and drafting tools for Australian projects: supply air, outdoor air, fan pressure, pipe size, drawing scale, duct sizing, and an AutoCAD add-in.",
  path: "/tools",
});

const commands: [string, string][] = [
  ["APSETUP", "Makes the duct, diffuser and tag layers, and asks your drawing scale once."],
  ["APDUCT", "Type the airflow, pick two points. It sizes the duct, draws it to scale and tags it."],
  ["APBEND", "Joins two ducts with a radius bend."],
  ["APDIFF", "Places a ceiling diffuser with its airflow."],
  ["APSUM", "Select diffusers to add up their air, and get the duct size that feeds them."],
  ["APROOM", "Click a room outline for its area, people and outdoor air."],
  ["APTAKE", "Adds up duct lengths and sheet metal by size, and saves a CSV."],
];

const standards: [string, string][] = [
  ["AS 1668.2", "Ventilation: outdoor air and exhaust rates"],
  ["AS 1668.1", "Fire and smoke control in air-handling systems"],
  ["AS 4254.1 and 4254.2", "Flexible and rigid ductwork: materials, gauge, sealing, supports"],
  ["NCC Volume One, Section J", "Energy efficiency: insulation, fan and pump power"],
  ["AS/NZS 3666", "Microbial control: cooling towers, access, cleaning"],
  ["AS/NZS 3500", "Plumbing and drainage, for condensate"],
  ["AS/NZS 3000", "Electrical wiring rules"],
  ["AS 1100", "Technical drawing: line types, lettering, scales"],
];

export default function ToolsPage() {
  return (
    <main id="main-content" className="page">
      <PageHeader crumb="HVAC tools" title="HVAC tools" lede="For design and drafting on Australian projects. Everything runs in your browser and remembers your last numbers." />
      <div className="container">
        <Toolbox />

        <section className="tools-row" aria-labelledby="duct-title">
          <div>
            <h2 id="duct-title">Size a duct system</h2>
            <p>
              Set the air each room needs and watch the whole layout resize, in plan or in 3D. Then{" "}
              <Link href="/line" className="text-link">
                run the workshop that makes it
              </Link>
              .
            </p>
          </div>
          <Button href="/duct" glyph="→">
            Open the duct model
          </Button>
        </section>

        <section id="addin" className="tools-addin" aria-labelledby="addin-title">
          <div className="tools-addin__text">
            <h2 id="addin-title">AutoCAD add-in</h2>
            <p>Seven commands that size and draft ducts inside AutoCAD, using the same equations as this page.</p>
            <p className="tools-addin__new">
              <strong>This is new, and has not been run in AutoCAD itself yet.</strong> Only its calculations and geometry were
              checked, outside AutoCAD. Try it on a copy of a drawing first.
            </p>
            <Button href="/files/AP-HVAC.zip" download glyph="↓">
              Download AP-HVAC
            </Button>
            <ol>
              <li>Unzip it. You get a folder called AP-HVAC.bundle.</li>
              <li>
                Put that folder in <code>%APPDATA%\Autodesk\ApplicationPlugins</code>
              </li>
              <li>Restart AutoCAD and type APSETUP.</li>
            </ol>
          </div>
          <dl>
            {commands.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="tools-standards" aria-labelledby="standards-title">
          <h2 id="standards-title">Which standard covers what</h2>
          <dl>
            {standards.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <p>
            These tools help you think and check. They don&apos;t replace the standards: confirm rates, limits and editions
            in your licensed copies, and have an engineer review the design. Editions change:{" "}
            <a className="text-link" href="https://store.standards.org.au/product/as-1668-2-2024">
              AS 1668.2 was revised in 2024
            </a>
            , and{" "}
            <a className="text-link" href="https://hvacrnews.com.au/regulations/ncc-2025-released-who-is-adopting-it/">
              each state is adopting NCC 2025 at its own date
            </a>
            , so ask which ones your project uses.
          </p>
          <ArrowLink href="/learning">My notes on MEP</ArrowLink>
        </section>
      </div>
    </main>
  );
}
