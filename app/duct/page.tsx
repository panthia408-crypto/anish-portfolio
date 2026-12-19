import type { Metadata } from "next";
import DuctSizer from "../components/duct/DuctSizer";
import PageHeader from "../components/PageHeader";
import { ArrowLink } from "../components/ui/Links";
import { pageMetadata } from "../lib/metadata";
import "../styles/pages.css";
import "../styles/duct.css";
import "../styles/duct3d.css";

export const metadata: Metadata = pageMetadata({
  title: "Size a duct",
  description: "A live supply-air drawing. Change the air a room needs and every duct resizes, by the equal-friction method.",
  path: "/duct",
});

export default function DuctPage() {
  return (
    <main id="main-content" className="page">
      <PageHeader crumb="Size a duct" title="Size a duct" lede="Change the air one room needs, and watch every duct before it resize." />
      <div className="container">
        <DuctSizer />
        <div className="dsz__method prose">
          <h2>How it works</h2>
          <p>
            Each length of the main carries the air for every room still ahead of it. The equal-friction method gives
            every length the same pressure loss per metre, so the duct steps down as rooms take their share.
          </p>
          <p>
            Friction comes from the Darcy-Weisbach equation with the Swamee-Jain friction factor, for galvanised steel
            and air at 20 °C. Rectangular sizes use the Huebscher equivalent diameter, rounded up to the next 50 mm.
          </p>
          <p>
            It covers straight duct only. Bends, branches, dampers and diffusers add losses of their own, so this is for
            learning, not for construction.
          </p>
          <div className="dsz__links">
            <ArrowLink href="/line">Run the workshop that makes these ducts</ArrowLink>
            <ArrowLink href="/learning">What I&apos;m learning in MEP</ArrowLink>
          </div>
        </div>
      </div>
    </main>
  );
}
