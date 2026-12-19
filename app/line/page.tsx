import type { Metadata } from "next";
import Workshop from "../components/line/Workshop";
import PageHeader from "../components/PageHeader";
import { ArrowLink } from "../components/ui/Links";
import { pageMetadata } from "../lib/metadata";
import "../styles/pages.css";
import "../styles/line.css";

export const metadata: Metadata = pageMetadata({
  title: "Run a duct workshop",
  description: "A 3D workshop you can run. Move ten people between six steps, find the bottleneck, and double the output without anyone working faster.",
  path: "/line",
});

export default function LinePage() {
  return (
    <main id="main-content" className="page">
      <PageHeader crumb="Run a duct workshop" title="Run a duct workshop" lede="Ten people, six steps. Work piles up where the line is slowest. Move people there and watch the pile go." />
      <div className="container">
        <Workshop />
        <div className="shop__notes prose">
          <h2>What is going on</h2>
          <p>A line finishes work only as fast as its slowest step. An hour saved at any other step is not an hour saved. This is the bottleneck, and finding it is the first job of an industrial engineer.</p>
          <p>The time a duct spends in the workshop follows Little&apos;s law: ducts on the floor divided by ducts finished per hour. With the same output, half the ducts on the floor means half the wait. That is why a limit on unfinished work helps.</p>
          <p>The work times here are examples I chose for learning, and each duct varies by up to 40% either way. They are not measurements of a real workshop. The figures above come from running the same model for ten eight-hour shifts.</p>
          <ArrowLink href="/duct">Size the ducts it makes</ArrowLink>
        </div>
      </div>
    </main>
  );
}
