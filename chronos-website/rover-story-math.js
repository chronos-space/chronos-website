// Scroll is the only clock: camera, materials, and assembly are reversible.
export const clamp01 = (value) => Math.max(0, Math.min(1, value));
export const smoother = (value) => {
  const t = clamp01(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const STORY_KEYS = [
  {
    at: 0,
    assembly: 1,
    blueprint: 1,
    materialReveal: 0,
    yaw: 0.72,
    elevation: 0.42,
    framing: 1.035,
    x: 0.655,
    mechanics: 0,
    electronics: 0,
    fov: 32,
  },
  {
    at: 0.05,
    assembly: 1,
    blueprint: 0.96,
    materialReveal: 0,
    yaw: 0.67,
    elevation: 0.43,
    framing: 1.03,
    x: 0.655,
    mechanics: 0,
    electronics: 0,
    fov: 32,
  },
  {
    at: 0.16,
    assembly: 0,
    blueprint: 0.9,
    materialReveal: 0,
    yaw: 0.72,
    elevation: 0.46,
    framing: 1.03,
    x: 0.655,
    mechanics: 0,
    electronics: 0,
    fov: 33,
  },
  {
    at: 0.2,
    assembly: 0,
    blueprint: 0.9,
    materialReveal: 0.5,
    yaw: 0.74,
    elevation: 0.46,
    framing: 1.03,
    x: 0.655,
    mechanics: 0.3,
    electronics: 0,
    fov: 33,
  },
  {
    at: 0.34,
    assembly: 0.27,
    blueprint: 0.85,
    materialReveal: 1,
    yaw: 0.87,
    elevation: 0.37,
    framing: 1.025,
    x: 0.655,
    mechanics: 1,
    electronics: 0,
    fov: 32,
  },
  {
    at: 0.47,
    assembly: 0.5,
    blueprint: 0.82,
    materialReveal: 1,
    yaw: 1.02,
    elevation: 0.28,
    framing: 1.025,
    x: 0.655,
    mechanics: 1,
    electronics: 0,
    fov: 30,
  },
  {
    at: 0.64,
    assembly: 0.71,
    blueprint: 0.8,
    materialReveal: 1,
    yaw: 0.62,
    elevation: 0.36,
    framing: 1.025,
    x: 0.655,
    mechanics: 1,
    electronics: 0,
    fov: 32,
  },
  {
    at: 0.73,
    assembly: 0.85,
    blueprint: 0.65,
    materialReveal: 1,
    yaw: 0.76,
    elevation: 0.63,
    framing: 1.025,
    x: 0.655,
    mechanics: 0.1,
    electronics: 1,
    fov: 34,
  },
  {
    at: 0.86,
    assembly: 1,
    blueprint: 0,
    materialReveal: 1,
    yaw: 0.67,
    elevation: 0.52,
    framing: 1.035,
    x: 0.655,
    mechanics: 0,
    electronics: 0.5,
    fov: 33,
  },
  {
    at: 0.93,
    assembly: 1,
    blueprint: 0,
    materialReveal: 1,
    yaw: 0.62,
    elevation: 0.43,
    framing: 1.085,
    x: 0.655,
    mechanics: 0,
    electronics: 0,
    fov: 32,
  },
  {
    at: 1,
    assembly: 1,
    blueprint: 0,
    materialReveal: 1,
    yaw: 0.6,
    elevation: 0.43,
    framing: 1.085,
    x: 0.655,
    mechanics: 0,
    electronics: 0,
    fov: 32,
  },
];
export const CHAPTERS = [
  { start: 0, end: 0.2, name: "Imagine it" },
  { start: 0.2, end: 0.35, name: "Build it" },
  { start: 0.35, end: 0.65, name: "Make it move" },
  { start: 0.65, end: 0.86, name: "Give it intelligence" },
  { start: 0.86, end: 1, name: "One complete project" },
];
export function storyState(progress) {
  const p = clamp01(progress);
  let i = 0;
  while (i < STORY_KEYS.length - 2 && p > STORY_KEYS[i + 1].at) i++;
  const a = STORY_KEYS[i],
    b = STORY_KEYS[i + 1],
    t = smoother((p - a.at) / (b.at - a.at)),
    state = { progress: p };
  for (const key of [
    "assembly",
    "blueprint",
    "materialReveal",
    "yaw",
    "elevation",
    "framing",
    "x",
    "mechanics",
    "electronics",
    "fov",
  ])
    state[key] = a[key] + (b[key] - a[key]) * t;
  state.chapter = CHAPTERS.findIndex((c) => p < c.end);
  if (state.chapter < 0) state.chapter = CHAPTERS.length - 1;
  return state;
}
export function captionOpacity(progress, index) {
  const { start, end } = CHAPTERS[index],
    p = clamp01(progress),
    fade = 0.014;
  return Math.min(
    index === 0 ? 1 : smoother((p - start) / fade),
    index === CHAPTERS.length - 1 ? 1 : 1 - smoother((p - (end - fade)) / fade),
  );
}
