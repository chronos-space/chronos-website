// The founding team: [name, role, bio], from the official content.
// Portraits and LinkedIn links will be added when supplied.
export const people = [
  [
    "Razan Hmede",
    "Engineering project development and mentoring",
    "Electromechanical engineer working in robotics development. Mentors university projects, leads the robotics course, and co-runs the Pre-University Program.",
  ],
  [
    "Rami Kronbi",
    "Engineering project development and mentoring",
    "Electromechanical engineer working in robotics. Mentors university projects, leads the robotics course, and co-runs the Pre-University Program.",
  ],
  [
    "Mohammad Younes",
    "Mechanical design project development and mentoring",
    "Mechanical engineer specializing in mechanical design. Mentors university projects, leads the mechanical design course, and co-runs the Pre-University Program.",
  ],
  [
    "Mohammad El Hajj Hassan",
    "Engineering project development and mentoring",
    "Mechanical engineer. Mentors university projects and leads the robotics course.",
  ],
  [
    "Hawraa Hallani",
    "Electrical engineering project development and mentoring",
    "Mechanical engineer working in electrical engineering. Mentors university projects and leads the electrical engineering course.",
  ],
  [
    "Raghad Hmede",
    "Software project development and mentoring",
    "Software developer. Mentors university software projects and contributes to the Pre-University Program.",
  ],
  [
    "William Hammad",
    "Software project development and mentoring",
    "Software developer. Mentors university software projects and contributes to the Pre-University Program.",
  ],
  [
    "Hadi Hosni",
    "Software project development and mentoring",
    "Software developer. Mentors university software projects and contributes to the Pre-University Program.",
  ],
  [
    "Najib Kheireddine",
    "Software project development and mentoring",
    "Software developer. Mentors university software projects and contributes to the Pre-University Program.",
  ],
];

/**
 * People's own sites, once they agree to be linked (docs/ENTITY-FACTS.md,
 * People). Our story links the name to the site, and structured data uses
 * the site's own ID for the person, so search engines join the two pages.
 * @type {Record<string, { url: string, id: string, profiles: string[] }>}
 */
export const personalSites = {
  "Rami Kronbi": {
    url: "https://ramikronbi.com/",
    id: "https://ramikronbi.com/#person",
    profiles: ["https://www.linkedin.com/in/rami-kronbi/"],
  },
};
