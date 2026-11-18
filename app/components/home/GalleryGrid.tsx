"use client";

import Image from "next/image";
import { useMemo, useState, type CSSProperties } from "react";
import { galleryCategories, type GalleryCategory, type GalleryPhoto } from "../../data/gallery";
import Lightbox from "../ui/Lightbox";

/** Frames shown at first, and added by each "Show more". Six columns on wide screens, so whole rows. */
const BATCH = 18;

type Filter = "all" | GalleryCategory;

/** Columns on the widest sheet; the last row is completed with empty frames up to a multiple of this. */
const COLUMNS = 6;

const frameNumber = (index: number) => String(index + 1).padStart(3, "0");

/**
 * "Beyond classroom": every photo on one contact sheet. All frames are the same size and numbered, so no photo
 * outranks another. Each one develops from grey as it comes in, pointing at one lifts it like a loupe while the
 * rest dim, and a click opens it in a framed viewer.
 */
export default function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(BATCH);
  const [open, setOpen] = useState<number | null>(null);

  const pool = useMemo(
    () => (filter === "all" ? photos : photos.filter((photo) => photo.category === filter)),
    [photos, filter],
  );
  const visible = pool.slice(0, shown);

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { all: photos.length, academic: 0, extracurricular: 0, visits: 0 };
    photos.forEach((photo) => {
      if (photo.category) result[photo.category] += 1;
    });
    return result;
  }, [photos]);

  return (
    <>
      <div className="gallery-filters" role="group" aria-label="Show photos from">
        {[{ value: "all" as Filter, label: "All" }, ...galleryCategories].map((option) => (
          <button
            key={option.value}
            type="button"
            className="gallery-filters__option"
            aria-pressed={filter === option.value}
            disabled={counts[option.value] === 0}
            onClick={() => {
              setFilter(option.value);
              setShown(BATCH);
            }}
          >
            {option.label}
            <span className="gallery-filters__count mono">{counts[option.value]}</span>
          </button>
        ))}
      </div>

      <div className="sheet">
        <div className="sheet__edge mono" aria-hidden="true">
          <span>Beyond classroom</span>
          <span>{pool.length} frames</span>
        </div>
        <ul className="sheet__grid" key={filter}>
          {visible.map((photo, index) => (
            <li key={photo.src} className="sheet__cell" style={{ "--i": index % BATCH } as CSSProperties}>
              <button type="button" className="sheet__frame" onClick={() => setOpen(index)}>
                <span className="sheet__photo">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 33vw, 50vw"
                    quality={85}
                    style={photo.position ? { objectPosition: photo.position } : undefined}
                  />
                </span>
                <span className="sheet__num mono" aria-hidden="true">
                  {frameNumber(index)}
                </span>
                <span className="sheet__caption mono" aria-hidden="true">
                  {photo.caption}
                </span>
              </button>
            </li>
          ))}
          {Array.from({ length: (COLUMNS - (visible.length % COLUMNS)) % COLUMNS }, (_, index) => (
            <li key={`empty-${index}`} className="sheet__cell sheet__cell--empty" aria-hidden="true">
              <span className="sheet__num mono">{frameNumber(visible.length + index)}</span>
            </li>
          ))}
        </ul>
        <div className="sheet__edge mono" aria-hidden="true">
          <span>Thapathali Campus, IOE</span>
          <span>
            {frameNumber(0)} to {frameNumber(visible.length - 1)}
          </span>
        </div>
      </div>

      <div className="gallery__controls">
        <p className="gallery__note mono">
          Showing {visible.length} of {pool.length} · events, achievements and visits
        </p>
        {shown < pool.length && (
          <button type="button" className="sheet__more" onClick={() => setShown((value) => value + BATCH)}>
            Show {Math.min(BATCH, pool.length - shown)} more
            <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>

      {open !== null && pool[open] && (
        <Lightbox
          compact
          title="Beyond classroom"
          photos={pool}
          index={open}
          onIndexChange={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
