// The parts of the site that aren't ready, shown on the Coming soon page
// (src/pages/coming-soon.astro). Other pages link to one of them by `id`
// (src/components/lab/ComingSoon.astro). Only state what is true: no dates
// until the team has set them. Remove an entry when its part goes live.
export const upcoming = [
  {
    id: "arabic",
    title: "The Arabic version",
    native: { text: "النسخة العربية", lang: "ar" },
    status: "Planned",
    text: "A full Arabic translation of this site. Until then, the original program content is available in the lab definition document.",
  },
  {
    id: "film",
    title: "The Chronos film",
    status: "Awaiting the approved film",
    text: "An introduction to the lab: the work, the people and the reason. It will play on the home page once the official film is supplied.",
  },
  {
    id: "projects",
    title: "Project records",
    status: "Being verified",
    text: "Records of university-initiated and Chronos-initiated projects. Each is published once its origin, team and stage are verified.",
  },
  {
    id: "photography",
    title: "Photography of the space",
    status: "Awaiting approved media",
    text: "Photos and video of the workspace, the equipment and the work in it, in place of the reserved frames across the site.",
  },
  {
    id: "schedule",
    title: "Program dates",
    status: "Phased with the lab’s capacity",
    text: "Live dates and availability for the four programs. Programs launch gradually; ask the team what is running now.",
  },
];

/** An upcoming part by id ("film", "arabic", ...). */
export function upcomingPart(id) {
  const found = upcoming.find((part) => part.id === id);
  if (!found) throw new Error(`No upcoming part named ${id}`);
  return found;
}
