import { site } from "../../data/site";
import { toolGroups } from "../../data/tools";
import Figure from "../ui/Figure";
import { ArrowLink } from "../ui/Links";
import Reveal, { stagger } from "../ui/Reveal";
import SpecList from "../ui/SpecList";

/** The full bio, photo, facts and tools. Used on /about. */
export default function AboutBody() {
  return (
    <div className="about grid container">
      <aside className="about__rail col-rail">
        <Figure
          src="/images/anish-mechtrix-speech.jpg"
          alt="Anish Panthi speaking at a podium on stage in front of the MechTRIX 2082 exhibition banner"
          width={2400}
          height={1600}
          ratio="3 / 2"
          sizes="(min-width: 64rem) 18rem, 100vw"
          number="01"
          animate="photo"
        />
        <SpecList
          items={[
            { term: "Now", value: `OJT in MEP, ${site.now.company}` },
            { term: "Projects", value: site.now.projects },
            { term: "Studying", value: `${site.degree}, ${site.campus}, 2022 to now` },
            { term: "Was", value: "President, SOIES Nepal, 2025 to 2026" },
            { term: "Learning", value: "AutoCAD MEP" },
          ]}
        />
        <ArrowLink href="/journey">Full timeline</ArrowLink>
      </aside>

      <div className="about__body col-main">
        <Reveal className="about__bio prose">
          <p className="lede">
            I&apos;m Anish, an Industrial Engineering student at Thapathali Campus, now on my on-the-job training in
            MEP at {site.now.company}.
          </p>
          <div className="about__beyond">
            <p className="label about__beyond-label">Beyond my studies</p>
            <p>
              Beyond my academic studies, I have been involved in engineering research, student leadership, and
              technical publication. My final-year research explored the potential of omnidirectional wind turbines
              as a renewable energy solution for urban environments, investigating how{" "}
              <mark className="about__mark">vent area and vent ratio</mark> influence power generation. I have also
              served SOIES Nepal for two years, first as <mark className="about__mark">Joint Secretary</mark> and
              later as <mark className="about__mark">President</mark>, contributing to student engagement and
              organizational development. Another significant experience was coordinating and designing{" "}
              <mark className="about__mark">Industrial Vision Vol. 11</mark>, managing its visual design and
              publication process from cover to print using Adobe InDesign and Photoshop.
            </p>
            <ul className="about__beyond-tags mono" aria-label="In short">
              <li>Research</li>
              <li>Leadership</li>
              <li>Publication</li>
            </ul>
          </div>
          <p>
            When something breaks, you don&apos;t patch the surface. You find the root cause and fix that.
            I&apos;ve carried that way of thinking into every room I&apos;ve been in, including the National
            Planning Commission at Singha Durbar, where I presented on the role of IE in reviving Nepal&apos;s
            industries.
          </p>
          <p>
            From my sixth semester, I was part of a wind turbine research project with my teacher, handling the
            design side. The original omnidirectional design is patented, so we studied something new: what
            happens to its power when the vent area and vent ratio change. It became my final-year project, and
            I&apos;ve defended it.
          </p>
          <p>
            During my term as president of SOIES Nepal, I coordinated our annual magazine, Industrial Vision
            Vol. 11. The deadline was close, the team wasn&apos;t sure we could do it, and hiring an editor was
            the easy way out. I said no.
          </p>
          <blockquote className="about__quote">
            <p>A student magazine should be made by students, from the articles and sponsors to the design.</p>
          </blockquote>
          <p>
            So I learned InDesign and designed the whole thing myself, print ready, while my friends spent weeks
            of late nights on Discord finalizing articles, interviews and infographics. We made it.
          </p>
          <p>
            Now I&apos;m going deep into MEP. I&apos;m doing my on-the-job training at {site.now.company}, which works
            on building projects in Australia, and learning how buildings actually work: how air, water and power
            get to every room.
          </p>
        </Reveal>

        <Reveal className="about__tools">
          <h2 className="about__tools-title label">Tools</h2>
          <div className="about__tool-groups">
            {toolGroups.map((group, index) => (
              <div key={group.title} className="about__tool-group" data-animate="" style={stagger(index)}>
                <h3>{group.title}</h3>
                <ul>
                  {group.tools.map((tool) => (
                    <li key={tool.name}>
                      {tool.name}
                      {tool.note && <span className="about__tool-note mono"> {tool.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
