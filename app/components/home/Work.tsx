import { beltItems } from "../../data/work";
import { ArrowLink } from "../ui/Links";
import Section from "../ui/Section";
import WorkIndex, { type IndexItem } from "./WorkIndex";

// The work belt from data/work.ts, its meta split into kind and date.
const items: IndexItem[] = [
  ...beltItems.map((item) => {
    const [kind, ...rest] = item.meta.split(" · ");
    return {
      id: item.id,
      title: item.title,
      kind,
      meta: rest.join(" · "),
      href: item.href,
      external: item.external,
      image: item.image,
    };
  }),
];

export default function Work() {
  return (
    <Section
      id="work"
      number="02"
      label="Work"
      title={
        <>
          Selected <em>work</em>
        </>
      }
      className="section--work"
    >
      <WorkIndex items={items} />
      <p className="section__more">
        <ArrowLink href="/projects">Every project, filterable</ArrowLink>
      </p>
    </Section>
  );
}
