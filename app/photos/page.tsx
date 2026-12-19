import type { Metadata } from "next";
import GalleryGrid from "../components/home/GalleryGrid";
import PageHeader from "../components/PageHeader";
import PhotoWall from "../components/three/PhotoWall";
import { phonePhotos } from "../data/photos";
import { pageMetadata } from "../lib/metadata";
import "../styles/home.css";
import "../styles/pages.css";
import "../styles/lab.css";

export const metadata: Metadata = pageMetadata({
  title: "Photos",
  description: `${phonePhotos.length} photos from Anish Panthi's phone: campus, SOIES Nepal, industrial visits and trips.`,
  path: "/photos",
});

export default function PhotosPage() {
  return (
    <main id="main-content" className="page">
      <PageHeader crumb="Photos" title="From my phone" lede={`${phonePhotos.length} photos from campus, SOIES Nepal, factory visits and the road.`} />
      <PhotoWall photos={phonePhotos} />
      <div className="container photos__sheet">
        <GalleryGrid photos={phonePhotos} />
      </div>
    </main>
  );
}
