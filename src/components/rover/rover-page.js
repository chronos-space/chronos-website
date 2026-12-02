// The rover page's markup (Program 01, Pre-University). Rendered at build
// time; ChronosRoverExperience brings it to life in the browser.
import { pathFor } from "../../data/routes.js";
import { CHAPTERS } from "../../three/rover-story-math.js";

export const PART_COPY = {
  chassis: [
    "Chassis & structure",
    "A red aluminum deck supports the mechanical and electronic assemblies.",
  ],
  bracket: [
    "Motor mounts",
    "Drilled metal brackets align the gearmotor shafts and carry loads into the chassis.",
  ],
  support: [
    "Sensor support",
    "A formed bracket positions the distance sensor at the front of the platform.",
  ],
  motor: [
    "DC geared motors",
    "Four geared motors turn electrical energy into controlled wheel movement.",
  ],
  wheel: [
    "Four wheels & hubs",
    "Rubber treads provide contact with the ground; each hub seats on its own motor shaft.",
  ],
  battery: [
    "Battery pack",
    "A rechargeable two-cell pack supplies the platform through its power connections.",
  ],
  controller: [
    "Microcontroller",
    "An ESP32-style development board illustrates where the control program can run.",
  ],
  driver: [
    "Motor driver",
    "Driver electronics connect low-power control signals to the four motors.",
  ],
  sensor: [
    "Distance sensor",
    "An ultrasonic sensor illustrates distance measurement as an input to a control system.",
  ],
  wiring: [
    "Wiring & connectors",
    "Individual leads connect power, control, motors, and sensing into one system.",
  ],
};
const facts = () =>
  `<dl class="story-facts"><div><dt>WHO IT’S FOR</dt><dd>Grades 11–12</dd></div><div><dt>DURATION</dt><dd>Two months</dd></div><div><dt>SCHEDULE</dt><dd>4 hours weekly<br>On weekends</dd></div><div><dt>YOUR TEAM</dt><dd>No more than three</dd></div></dl>`;
const chapterContent = [
  `<span class="story-eyebrow">CHRONOS / PRE-UNIVERSITY PROGRAM</span><h1 id="rover-story-title">IMAGINE<br><em>IT.</em></h1><p class="story-tagline">Build. Program. Experiment.</p><p class="story-copy">Explore your future through a hands-on project. Before a machine moves, imagine how its parts will work together.</p><p class="story-aside">An introduction to connected engineering skills for Grades 11–12.</p>`,
  `<span class="story-eyebrow">02 / DESIGN & FABRICATION</span><h2>BUILD<br><em>IT.</em></h2><p class="story-copy">A foundation. A mounting point. A precise fit.</p><p class="story-copy">Explore mechanical design, 3D design and printing as you turn an idea into parts that belong together.</p>`,
  `<span class="story-eyebrow">03 / ELECTRICAL SYSTEMS & ROBOTICS</span><h2>MAKE IT<br><em>MOVE.</em></h2><p class="story-copy">Four motors. Four wheels. One connected mechanism.</p><p class="story-copy">Discover how electrical systems and mechanical design meet to create controlled movement.</p>`,
  `<span class="story-eyebrow">04 / ELECTRONICS, CODE & SENSING</span><h2>GIVE IT<br><em>INTELLIGENCE.</em></h2><p class="story-copy">Connect power, control, and sensing. Explore programming, electronics, and AI applications as part of the wider course.</p><p class="story-aside">This model illustrates an integrated system; it does not demonstrate autonomous or AI-powered operation.</p>`,
  `<span class="story-eyebrow">05 / ONE COMPLETE PROJECT</span><h2>ONE COMPLETE<br><em>PROJECT.</em></h2><p class="story-copy">Combine different skills in a project you design, build, and test together. Explore your abilities before choosing a university major.</p>${facts()}<a class="story-cta" href="${pathFor("contact")}">Ask about the program <span>↗</span></a>`,
];

export function roverPage() {
  return `<div class="page rover-program-page"><section class="rover-narrative rover-is-loading" aria-labelledby="rover-story-title"><div class="rover-world">
    <div class="rover-canvas" role="group" aria-label="Chronos educational rover assembly story"></div><div class="story-shade" aria-hidden="true"></div>
    <div class="story-panels">${chapterContent.map((copy, i) => `<article class="story-caption story-caption-${i}" data-chapter="${i}"${i ? ' inert aria-hidden="true"' : ""}>${copy}</article>`).join("")}</div>
    <div class="story-annotations" role="group" aria-label="Rover system annotations">${[
      ["chassis", 0.23, 0.34, "CHASSIS", "STRUCTURAL DESIGN"],
      ["motor-1", 0.37, 0.48, "DC MOTORS", "MOTION"],
      ["wheel-1", 0.51, 0.63, "WHEEL HUBS", "AXLE ALIGNMENT"],
      ["controller", 0.69, 0.78, "CONTROLLER", "ELECTRONICS"],
      ["sensor", 0.79, 0.85, "SENSORS", "INPUT"],
    ]
      .map(
        ([key, start, end, name, detail]) =>
          `<button type="button" data-rover-part="${key}" data-start="${start}" data-end="${end}" class="story-label" tabindex="-1"><i></i><span>${name}<small>${detail}</small></span></button>`,
      )
      .join("")}</div>
    <div class="story-loading" role="status"><span></span><p>Preparing your exploration…</p></div><p class="story-fallback" hidden>The interactive scene could not load. The program continues below.</p>
    <div class="story-selection" hidden aria-live="polite"><button type="button" aria-label="Close component information">×</button><strong></strong><p></p></div>
    <details class="story-inspection" hidden><summary>Explore the rover <span>↗</span></summary><div><label>Choose a system<select aria-label="Inspect a rover system"><option value="">Select a system</option>${Object.entries(
      PART_COPY,
    )
      .map(([key, [name]]) => `<option value="${key}">${name}</option>`)
      .join(
        "",
      )}</select></label><div class="story-view-actions"><button type="button" data-story-view="out">Zoom out</button><button type="button" data-story-view="in">Zoom in</button><button type="button" data-story-view="reset">Reset view</button></div><p>Drag the rover to turn it. Use + / − to zoom, or arrow keys to orbit.</p></div></details>
    <div class="story-footer"><span class="story-scroll-cue">SCROLL TO DISCOVER <i>↓</i></span><span class="story-model-note">CHRONOS / EDUCATIONAL ROVER - DESIGN STUDY</span></div>
    </div><div class="story-transcript">${chapterContent
      .slice(1)
      .map(
        (copy, i) =>
          `<section aria-label="${CHAPTERS[i + 1].name}">${copy}</section>`,
      )
      .join("")}</div></section>
    <section class="story-after story-outcomes"><div class="story-section-label">THE PRE-UNIVERSITY PROGRAM / WHAT YOU TAKE WITH YOU</div><div class="story-after-grid"><h2>EXPERIENCE FIRST.<br>CHOOSE WITH<br><em>CLARITY.</em></h2><div><p class="story-lead">Get a clearer picture of your interests and abilities before university.</p><p>Explore several fields hands-on. Apply a range of skills together in a complete project you design, build and test yourselves. Choose your major based on real experience.</p><p class="story-metaphor">The Chronos rover illustrates how disciplines connect. Students work on their own hands-on project; the course does not necessarily build this exact rover.</p></div></div><div class="story-outcome-notes"><div><h3>Work across disciplines.</h3><p>Connect technical knowledge through an integrated, hands-on project.</p></div><div><h3>Learn as a team.</h3><p>Work in a group of no more than three, making and testing decisions together.</p></div><div><h3>Discover your direction.</h3><p>Experience fields before university and understand your interests through practice.</p></div></div></section>
    <section class="story-after story-program-information"><div class="story-section-label">THE FORMAT</div><div class="story-after-grid"><h2>TWO MONTHS.<br>A DIFFERENT<br><em>PERSPECTIVE.</em></h2><div>${facts()}<p>The program is built around a hands-on project. Students explore programming, engineering design, 3D design and printing, electronics, electrical systems and integration, AI applications, and the design and operation of robotic systems.</p></div></div></section>
    <section class="story-after story-finale"><div class="story-section-label">YOUR NEXT STEP</div><a class="story-final-link" href="${pathFor("contact")}"><h2>WHAT WILL<br>YOU <em>BUILD?</em></h2><span>↗</span></a><p>Ask about the Pre-University Program.</p><a href="${pathFor("programs")}" class="story-back-link">Explore all Chronos programs ↗</a></section></div>`;
}
