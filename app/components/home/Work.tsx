import { beltItems } from "../../data/work";
import Section from "../ui/Section";
import WorkBelt from "./WorkBelt";

// Each row carries its own half of the work, so no card appears in both.
const half = Math.ceil(beltItems.length / 2);
const firstRow = beltItems.slice(0, half);
const secondRow = beltItems.slice(half);

export default function Work() {
  return (
    <Section
      id="work"
      number="01"
      label="Work"
      title="Things I made or led"
      className="section--belt"
      bleed={
        <div className="belts">
          <WorkBelt items={firstRow} direction={1} row="top" />
          <WorkBelt items={secondRow} direction={-1} row="bottom" />
        </div>
      }
    />
  );
}
