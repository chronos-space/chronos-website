// 3D printing at the lab: what the Services page's 3D printing field says
// (/services/#3d-printing), from the owners'
// answers (2026-12-09, SEO-GEO roadmap item 10). No prices and no size limit:
// the owners keep them to the conversation. Change a fact here and the page,
// its structured data and llms.txt follow.
import { equipment } from "./equipment.js";

/** The printers, as The space lists them ("3 Bambu Lab A1 Combo 3D printers"). */
export const PRINTERS = equipment.find(([, name]) => /Bambu/.test(name))[1];

/** [material, what it is for]. */
export const MATERIALS = [
  ["PLA", "Rigid, for prototypes, models and most parts"],
  ["PETG", "Tougher and more heat-resistant, for functional parts"],
  ["TPU", "Flexible, for grips, seals and bumpers"],
];

export const COLOURS = "Up to four colours in one part";

/** The 3D files the team prints from. */
export const FILES = ["STL", "3MF", "STEP", "OBJ"];

export const DESIGN =
  "No file? The team models the part from a sketch, a photo, measurements or an idea";

export const DELIVERY =
  "Pick-up at the lab by appointment, or delivery anywhere in Lebanon";

export const TIME = "Agreed per job";

/** What people print here, [name, example]. */
export const USES = [
  ["Prototypes", "From a first test part to a refined one"],
  [
    "Student projects",
    "Parts for university and final-year projects, robotics and competitions",
  ],
  [
    "Replacement parts",
    "For machines, appliances and equipment, when the original is broken or hard to find",
  ],
  ["Enclosures and models", "Cases for electronics, and display models"],
];

/** How a job goes, [step, what happens]. */
export const STEPS = [
  ["Send", "A 3D file, or a sketch, photo or idea"],
  ["Agree", "Material, colours and time"],
  ["Print", "Designed first if needed, then printed"],
  ["Collect", "Pick-up at the lab, or delivery in Lebanon"],
];

/** One paragraph for llms.txt and the Service's description. */
export const SUMMARY = `3D printing and prototyping at the Chronos lab in Beirut, on ${PRINTERS.replace(/^3 /, "three ")}: prototypes, parts for student projects, replacement parts, enclosures and models. In PLA, PETG or flexible TPU, in up to four colours in one part. Chronos prints from STL, 3MF, STEP or OBJ files, or designs the part from a sketch or idea. ${DELIVERY}; time ${TIME.toLowerCase()}.`;
