import { site, socials } from "../../data/site";
import { ArrowLink } from "../ui/Links";
import { isPlaceholder } from "../ui/Placeholder";
import RevealText from "../ui/RevealText";
import ContactForm from "./ContactForm";

export default function Contact() {
  return (
    <section id="contact" className="call is-dark" aria-labelledby="contact-title">
      <div className="container">
        <p className="label call__label">
          <span className="call__num">05</span> Contact
        </p>
        <RevealText as="h2" id="contact-title" className="call__title" text={"Let's build\nsomething *together.*"} />

        <div className="call__grid">
          <div className="call__direct" data-animate="">
            <p className="call__avail">
              Currently on OJT in MEP design at {site.now.company}. Firms, engineers and juniors with questions are all
              welcome. I reply to every message.
            </p>
            {!isPlaceholder(site.email) && (
              <a className="call__email" href={`mailto:${site.email}`}>
                <span className="call__email-text">{site.email}</span>
                <span className="call__email-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            )}
            <p className="call__links">
              {socials
                .filter((social) => social.primary)
                .map((social) => (
                  <ArrowLink key={social.label} href={social.href} external>
                    {social.label}
                  </ArrowLink>
                ))}
              <ArrowLink href={site.cv.href} download>
                CV (PDF, {site.cv.size})
              </ArrowLink>
            </p>
          </div>

          <div className="call__write" data-animate="">
            <p className="label call__write-label">Or write here</p>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
