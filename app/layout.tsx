import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import "lenis/dist/lenis.css";
import GlassDock from "./components/GlassDock";
import SiteFooter from "./components/SiteFooter";
import SiteNav from "./components/SiteNav";
import ScrollAnimator from "./components/ui/ScrollAnimator";
import SmoothScroll from "./components/ui/SmoothScroll";
import { site } from "./data/site";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/chrome.css";
import "./styles/glass.css";

// Display: a fine, high-contrast serif for headings. Text: a tight grotesk for everything else.
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const sans = Inter_Tight({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const description =
  "Anish Panthi is an Industrial Engineering student from Thapathali Campus, IOE, on his on-the-job training in MEP design at SG Design Nepal, working on Australian building projects. He led SOIES Nepal and designed Industrial Vision Vol. 11.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Anish Panthi, Industrial Engineer",
    template: "%s · Anish Panthi",
  },
  description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_US",
    title: "Anish Panthi, Industrial Engineer",
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Anish Panthi, Industrial Engineer",
    description,
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <SiteNav />
        {children}
        <SiteFooter />
        <GlassDock />
        <ScrollAnimator />
        <SmoothScroll />
      </body>
    </html>
  );
}
