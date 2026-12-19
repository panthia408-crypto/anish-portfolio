import type { GalleryCategory, GalleryPhoto } from "./gallery";

// College photos from public/soies/, saved there under descriptive names. Captions are written from those names.
// "featured" ones run in the Moments filmstrip on the home page; every one of them is also in the contact sheet.
// "My speech after welcome.......jpg" is left out: the file is stored sideways. Rotate it and add it here.

type Moment = {
  file: string;
  width: number;
  height: number;
  caption: string;
  /** A short line under the caption: where, or what it was. */
  context: string;
  category: GalleryCategory;
  featured?: boolean;
  position?: string;
};

const moments: Moment[] = [
  { file: "Me presenting proposal for industrial revival in NPC.jpg", width: 1536, height: 2048, caption: "Presenting a proposal for industrial revival", context: "National Planning Commission, Singha Durbar", category: "extracurricular", featured: true, position: "50% 40%" },
  { file: "After presentation in NPC, with hon. Pukar malla.jpg", width: 2048, height: 1536, caption: "After the presentation, with Hon. Pukar Malla", context: "National Planning Commission", category: "extracurricular", featured: true },
  { file: "Me giving ending speech after MechTRIX at Pulchowk Campus.JPG", width: 5184, height: 3456, caption: "Closing speech at MechTRIX 2082", context: "Pulchowk Campus", category: "extracurricular", featured: true, position: "45% 40%" },
  { file: "IOE Dean revealing Industrial Vision 11 magazine..jpg", width: 2400, height: 1600, caption: "The IOE Dean unveils Industrial Vision Vol. 11", context: "The magazine I coordinated and designed", category: "extracurricular", featured: true },
  { file: "during Yathartha 3.0, me as coordinator..jpg", width: 2048, height: 1435, caption: "Coordinating Yathartha 3.0", context: "Thapathali Campus engineering fest", category: "extracurricular", featured: true },
  { file: "showing VC of TU and Dean of IOE our departmental projects.jpg", width: 1600, height: 1066, caption: "Showing the TU Vice-Chancellor and IOE Dean our department's projects", context: "Yathartha 3.0", category: "academic", featured: true },
  { file: "Our 18th SOIES Nepal committee.jpg", width: 2400, height: 1600, caption: "The 18th SOIES Nepal committee", context: "My term as President, 2025 to 2026", category: "extracurricular", featured: true },
  { file: "defended final year project.jpg", width: 800, height: 963, caption: "Final-year project, defended", context: "Thapathali Campus, IOE", category: "academic", featured: true, position: "50% 60%" },
  { file: "after interview for IV11 with Mr. Ishwar GC.jpeg", width: 3429, height: 2196, caption: "After interviewing Mr. Ishwor GC for Industrial Vision Vol. 11", context: "Industrial Vision Vol. 11", category: "extracurricular", featured: true },
  { file: "As SabhaAdekshya of Welcome and Farewell Program 2082.jpg", width: 2048, height: 1368, caption: "Chairing the Welcome and Farewell Program 2082", context: "As Sabhadhyaksha", category: "extracurricular", featured: true },
  { file: "Me giving certificate in MechTRIX to the winners of project demonstration.jpg", width: 2400, height: 1600, caption: "Certificates for the MechTRIX project demonstration winners", context: "MechTRIX 2082", category: "extracurricular", featured: true },
  { file: "me as host during IV 10 launch..JPG", width: 6000, height: 4000, caption: "Hosting the Industrial Vision Vol. 10 launch", context: "Industrial Vision Vol. 10", category: "extracurricular", featured: true, position: "30% 50%" },
  { file: "with team outside NPC.jpg", width: 2048, height: 1536, caption: "With the team outside the National Planning Commission", context: "National Planning Commission", category: "visits" },
  { file: "with hod outside NPC.jpg", width: 1285, height: 1285, caption: "With our Head of Department outside the NPC", context: "National Planning Commission", category: "visits" },
  { file: "Presenting for research grant of O wind turbine at.jpg", width: 1280, height: 960, caption: "Pitching the O-Wind turbine for a research grant", context: "Final-year project", category: "academic" },
  { file: "Industrial Visit at shivam cement factory.jpg", width: 800, height: 1066, caption: "Industrial visit, Shivam Cement", context: "Factory visit", category: "visits" },
  { file: "after revealing IV10.jpg", width: 2048, height: 1365, caption: "Unveiling Industrial Vision Vol. 10", context: "Industrial Vision Vol. 10", category: "extracurricular" },
  { file: "with the VC, Dean ,Campus Chief, Asst.Campus chief , HOD and every guests of Yathartha 3.0.jpg", width: 1600, height: 1066, caption: "With the VC, Dean, Campus Chiefs, HoD and guests of Yathartha 3.0", context: "Yathartha 3.0", category: "extracurricular" },
  { file: "Deep Prajwolan during welco...................jpg", width: 2048, height: 1368, caption: "Lighting the lamp at the welcome programme", context: "Deep Prajwalan", category: "extracurricular" },
  { file: "Asst.Campus Chief providing TOL for completing tenure as JS of soies nepal.jpg", width: 2048, height: 1542, caption: "A token of love from the Assistant Campus Chief for my term as Joint Secretary", context: "SOIES Nepal", category: "extracurricular" },
  { file: "Providing TOL to pass out batch after farewell.jpg", width: 2048, height: 1368, caption: "A token of love for the graduating batch", context: "Farewell programme", category: "extracurricular" },
  { file: "With Asst.Prof. Bishowram Parajuli sir.jpg", width: 2048, height: 1368, caption: "With Asst. Prof. Bishowram Parajuli", context: "Annual celebration", category: "academic" },
  { file: "With Asst.Prof. Sudan Neupane sir.jpg", width: 2048, height: 1368, caption: "With Asst. Prof. Sudan Neupane", context: "Annual celebration", category: "academic" },
  { file: "With Prof.Dr. Govinda Raj Pokhrel sir.jpg", width: 2048, height: 1368, caption: "With Prof. Dr. Govinda Raj Pokhrel", context: "Annual celebration", category: "academic" },
  { file: "With Secretary of SOIES Nepal 18th team.jpg", width: 2048, height: 1365, caption: "With the Secretary of the 18th SOIES Nepal team", context: "MechTRIX 2082", category: "extracurricular" },
  { file: "With the winners of mechtrix project demonstration.jpg", width: 2048, height: 1365, caption: "With the winners of the MechTRIX project demonstration", context: "MechTRIX 2082", category: "extracurricular" },
  { file: "after collaboration meeting with SOMAES team.jpg", width: 1536, height: 2048, caption: "After a collaboration meeting with the SOMAES team", context: "SOIES Nepal", category: "extracurricular" },
  { file: "after completion finantial literacy workshop with ceo and team of broker 90..jpg", width: 3183, height: 1316, caption: "After the financial literacy workshop, with the CEO and team of Broker 90", context: "Workshop", category: "extracurricular" },
  { file: "me giving tol to guest after IE Talks.jpg", width: 736, height: 1000, caption: "A token of love for our guest after IE Talks", context: "IE Talks", category: "extracurricular" },
  { file: "With Prof.Dr. Govinda Raj Pokhrel sir 2.jpg", width: 2048, height: 1368, caption: "With Prof. Dr. Govinda Raj Pokhrel", context: "Annual celebration", category: "academic" },
];

/** URL of a file in public/soies, with spaces and the other characters in these names escaped. */
const url = (file: string) => `/soies/${encodeURIComponent(file)}`;

function toPhoto(moment: Moment): GalleryPhoto {
  return {
    src: url(moment.file),
    width: moment.width,
    height: moment.height,
    alt: moment.caption,
    caption: moment.caption,
    category: moment.category,
    position: moment.position,
  };
}

export type FeaturedMoment = GalleryPhoto & { context: string };

export const featuredMoments: FeaturedMoment[] = moments
  .filter((moment) => moment.featured)
  .map((moment) => ({ ...toPhoto(moment), context: moment.context }));

export const momentPhotos: GalleryPhoto[] = moments.map(toPhoto);

export const momentByFile = (file: string) => {
  const moment = moments.find((entry) => entry.file === file);
  return moment ? { ...toPhoto(moment), context: moment.context } : undefined;
};
