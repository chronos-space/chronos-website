// The Programs exhibits' films (src/assets/exhibits/, written by
// scripts/encode-film.mjs): each exhibit's frames in order, and where the
// network's nodes are in every frame. Loaded only on the Programs page.
import network from "../assets/exhibits/network.json";

const files = import.meta.glob("../assets/exhibits/*/*.avif", {
  eager: true,
  query: "?url",
  import: "default",
});

/** The frames of one exhibit ("rover", "network", "glove" or "workspace"). */
const frames = (kind) =>
  Object.keys(files)
    .filter((path) => path.includes(`/exhibits/${kind}/`))
    .sort()
    .map((path) => files[path]);

export const films = {
  rover: { frames: frames("rover") },
  network: { frames: frames("network"), labels: network },
  glove: { frames: frames("glove") },
  workspace: { frames: frames("workspace") },
};
