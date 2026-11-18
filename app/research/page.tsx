import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import FlowHero from "../components/research/FlowHero";
import { Timeline } from "../components/research/ResearchParts";
import ResearchBody from "../components/sections/ResearchBody";
import { pageMetadata } from "../lib/metadata";
import { research } from "../data/research";
import "../styles/pages.css";
import "../styles/research.css";

export const metadata: Metadata = pageMetadata({
  title: "Research",
  description:
    "Final year research by Anish Panthi: how the vent area and inlet-to-outlet vent ratio of an omnidirectional wind turbine affect its torque and power output.",
  path: "/research",
});

export default function ResearchPage() {
  return (
    <main id="main-content" className="page rpage">
      <FlowHero>
        <p className="label page-head__crumb">
          <Link href="/" className="text-link">
            Home
          </Link>
          <span aria-hidden="true"> / </span>
          <span>Research</span>
        </p>
        <h1 id="research-title" className="rhero__title">
          {research.title.split(" ").map((word, index) => (
            <span key={index}>
              {index > 0 && " "}
              <span className="rhero__word">
                <span style={{ "--i": index } as CSSProperties}>{word}</span>
              </span>
            </span>
          ))}
        </h1>
        <p className="lede rhero__lede">{research.summary}</p>
      </FlowHero>

      <div className="container">
        <Timeline />
      </div>

      <ResearchBody />
    </main>
  );
}
