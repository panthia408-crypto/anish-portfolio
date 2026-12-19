import Image from "next/image";
import { site } from "../../data/site";
import { ArrowLink, Button } from "../ui/Links";
import Parallax from "../ui/Parallax";
import HeroAir from "../three/HeroAir";

const facts = [
  { term: "Now", value: "MEP design trainee, SG Design Nepal" },
  { term: "Studied", value: "B.E. Industrial Engineering, IOE Thapathali" },
  { term: "Previously", value: "President, SOIES Nepal" },
  { term: "Based in", value: "Kathmandu, Nepal" },
];

export default function Hero() {
  const [first, last] = site.name.split(" ");

  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroAir />
      <div className="container hero__grid">
        <p className="hero__eyebrow label">
          <span className="hero__dot" aria-hidden="true" />
          Industrial Engineer · MEP design
        </p>

        <h1 id="hero-title" className="hero__name">
          <span className="hero__line">
            <span>{first}</span>
          </span>
          <span className="hero__line hero__line--indent">
            <span>
              <em>{last}</em>
            </span>
          </span>
        </h1>

        <figure className="hero__portrait">
          <Parallax speed={0.06} className="hero__plate">
            <Image
              src="/images/anish-portrait.jpg"
              alt="Portrait of Anish Panthi in a dhaka topi and a navy blazer"
              width={1080}
              height={1080}
              priority
              sizes="(min-width: 64rem) 26vw, 80vw"
            />
          </Parallax>
          <figcaption className="hero__caption mono">
            <span>Anish Panthi</span>
            <span>Kathmandu, 2026</span>
          </figcaption>
        </figure>

        <div className="hero__copy">
          <p className="hero__lede">
            I work on the systems that let buildings breathe. Currently on my on-the-job training in{" "}
            <em>MEP design</em> at {site.now.company}, on projects for Australia.
          </p>
          <div className="hero__actions">
            <Button href="#contact" glyph="→">
              Get in touch
            </Button>
            <ArrowLink href="/about">About me</ArrowLink>
          </div>
        </div>
      </div>

      <div className="container">
        <dl className="hero__facts">
          {facts.map((fact, index) => (
            <div key={fact.term} style={{ animationDelay: `${900 + index * 90}ms` }}>
              <dt className="label">{fact.term}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
