import { curatedPhotos } from "../../data/gallery";
import { momentPhotos } from "../../data/moments";
import { getCollegePhotos } from "../../lib/collegeGallery";
import Section from "../ui/Section";
import GalleryGrid from "./GalleryGrid";

export default async function Gallery() {
  const uploaded = await getCollegePhotos();

  return (
    <Section
      id="gallery"
      number="05"
      label="Contact sheet"
      title={
        <>
          Beyond the <em>classroom</em>
        </>
      }
    >
      <GalleryGrid photos={[...momentPhotos, ...uploaded, ...curatedPhotos]} />
    </Section>
  );
}
