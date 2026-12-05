// Sorts the film's files (src/assets/journey/, written by
// scripts/encode-film.mjs) into the five shots. A frame is named
// "<shot number>-<shot>-<frame>.avif", a still "<aspect>-<shot number>-<shot>.webp".
const SHOTS = 5;
const name = (path) => path.slice(path.lastIndexOf("/") + 1);

export function film(frames, stills) {
  const shots = Array.from({ length: SHOTS }, () => []);
  for (const path of Object.keys(frames).sort())
    shots[Number(name(path)[0])]?.push(frames[path]);
  return {
    frames: shots,
    stills: Object.keys(stills)
      .sort()
      .map((path) => stills[path]),
  };
}
