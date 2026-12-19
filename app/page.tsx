import type { Metadata } from "next";
import Contact from "./components/home/Contact";
import Hero from "./components/home/Hero";
import Intro from "./components/home/Intro";
import Moments from "./components/home/Moments";
import Now from "./components/home/Now";
import Publication from "./components/home/Publication";
import Work from "./components/home/Work";
import { featuredMoments, momentPhotos } from "./data/moments";
import { site, socials } from "./data/site";
import "./styles/home.css";
import "./styles/duct3d.css";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  image: `${site.url}/images/anish-portrait.jpg`,
  jobTitle: "MEP design trainee",
  worksFor: { "@type": "Organization", name: "SG Design Nepal" },
  email: `mailto:${site.email}`,
  homeLocation: { "@type": "Place", name: "Malarani-5, Arghakhanchi, Nepal" },
  affiliation: {
    "@type": "CollegeOrUniversity",
    name: "Thapathali Campus, Institute of Engineering, Tribhuvan University",
    address: { "@type": "PostalAddress", addressLocality: "Kathmandu", addressCountry: "NP" },
  },
  knowsAbout: ["MEP design", "Building services", "Industrial Engineering", "Editorial design", "AutoCAD MEP"],
  sameAs: socials.map((social) => social.href),
};

export default function Home() {
  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
      <Hero />
      <Intro />
      <Now />
      <Work />
      <Moments items={featuredMoments} all={momentPhotos} />
      <Publication />
      <Contact />
    </main>
  );
}
