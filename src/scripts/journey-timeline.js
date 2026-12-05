// Where the homepage film is at a given point of the scroll. Pure functions,
// shared by the player (journey-film.js) and its unit test.
//
// Progress p runs from 0 to 4: a whole number is a chapter at rest. Each
// chapter has its own shot, and two shots meet halfway between chapters.

export const LAST = 4;
// How much of a chapter the dissolve between two shots takes, either side.
export const DISSOLVE = 0.085;

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const smooth = (a, b, t) => {
  const v = clamp((t - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};

/**
 * A shot's own time (0-1) at progress p. The first and last chapters have
 * half a chapter of scrolling each, the middle ones a whole one.
 */
export const shotTime = (shot, p) =>
  clamp(
    shot === 0 ? p / 0.5 : shot === LAST ? (p - 3.5) / 0.5 : p - (shot - 0.5),
    0,
    1,
  );

/**
 * The shots on screen at progress p: `from` alone (to is -1), or `from`
 * dissolving into `to` by `mix` (0-1).
 */
export function shotsAt(p) {
  const shot = clamp(Math.floor(p + 0.5), 0, LAST);
  const edge = shot + 0.5;
  if (shot < LAST && p > edge - DISSOLVE)
    return {
      from: shot,
      to: shot + 1,
      mix: smooth(edge - DISSOLVE, edge + DISSOLVE, p),
    };
  if (shot > 0 && p < shot - 0.5 + DISSOLVE)
    return {
      from: shot - 1,
      to: shot,
      mix: smooth(shot - 0.5 - DISSOLVE, shot - 0.5 + DISSOLVE, p),
    };
  return { from: shot, to: -1, mix: 0 };
}
