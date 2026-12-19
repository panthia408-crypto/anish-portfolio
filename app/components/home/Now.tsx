import Link from "next/link";
import { site } from "../../data/site";
import LocalTime from "../ui/LocalTime";
import Section from "../ui/Section";
import DuctModelView from "../duct/DuctModelView";

export default function Now() {
  return (
    <Section
      id="now"
      number="01"
      label="Currently"
      title={
        <>
          On the job at <em>SG&nbsp;Design</em> Nepal
        </>
      }
      className="section--now"
    >
      <div className="now">
        <div className="now__text">
          <p className="now__lede">
            I&apos;m doing my on-the-job training in <em>MEP</em> at {site.now.company}, a firm that works on building
            projects in <em>Australia.</em> The heating, cooling and air of a building, designed from Kathmandu for sites
            on the other side of the world.
          </p>

          <dl className="now__specs">
            <div>
              <dt className="label">Role</dt>
              <dd>{site.now.role}</dd>
            </div>
            <div>
              <dt className="label">Firm</dt>
              <dd>{site.now.company}, Kathmandu</dd>
            </div>
            <div>
              <dt className="label">Projects</dt>
              <dd>{site.now.projects}</dd>
            </div>
            <div>
              <dt className="label">Field</dt>
              <dd>Mechanical, electrical and plumbing (MEP)</dd>
            </div>
          </dl>

          <div className="now__clocks mono" aria-label="Local times">
            <LocalTime className="now__clock" prefix="Kathmandu" />
            <span className="now__clock-link" aria-hidden="true" />
            <LocalTime
              className="now__clock"
              prefix="Sydney"
              timeZone="Australia/Sydney"
              title="Local time in Sydney, Australia"
            />
          </div>
        </div>

        <figure className="now__plan" data-animate="plan">
          <DuctModelView />
          <figcaption className="mono">
            <span className="now__fig">Fig. 01</span> A supply-air layout, the kind of system MEP design is about.
            Drag to turn it. <Link href="/duct" className="text-link">Size it yourself</Link>
          </figcaption>
        </figure>
      </div>
    </Section>
  );
}
