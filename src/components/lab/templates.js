// Page templates (HTML strings), rendered at build time by src/pages.
import { programs, people, equipment } from "../../data/site-content.js";
import { pathFor } from "../../data/routes.js";
const label = (text) => `<div class="lab-label">${text}</div>`;
const link = (text, to, primary = false) =>
  `<a class="lab-link${primary ? " lab-link-primary" : ""}" href="${pathFor(to)}">${text}<span aria-hidden="true">↗</span></a>`;
const wrap = (name, content) =>
  `<div class="page lab-page lab-${name}">${content}</div>`;
const head = (index, title, copy, extra = "") =>
  `<section class="lab-masthead">${label(`CHRONOS / ${index}`)}<div class="lab-mast-grid"><h1>${title}</h1><div class="lab-mast-copy"><p>${copy}</p>${extra}</div></div><div class="lab-mast-line"><span>TECHNICAL EXPERTISE. PRODUCTIVE CAPACITY.</span><span>LEBANON / CHRONOS LAB</span></div></section>`;
const sectionHead = (n, title, copy = "") =>
  `<div class="lab-section-head"><div>${label(n)}<h2 data-reveal>${title}</h2></div>${copy ? `<p>${copy}</p>` : ""}</div>`;
const media = (
  name,
  kind = "PHOTOGRAPHY",
  detail = "Approved media will be added here.",
) =>
  `<div class="lab-media" role="img" aria-label="${name}: media placeholder"><span class="lab-media-corner">CH / MEDIA RESERVED</span><div class="lab-media-center"><span class="lab-media-mark" aria-hidden="true">+</span><strong>${name}</strong><small>${kind} / PENDING</small></div><span class="lab-media-note">${detail}</span></div>`;
const cta = (
  title = "WHAT WILL<br>YOU <em>BUILD?</em>",
  copy = "A program. A project. A productive collaboration.",
) =>
  `<section class="lab-cta">${label("THE NEXT STEP")}<a href="${pathFor("contact")}"><h2 data-reveal>${title}</h2><span aria-hidden="true">↗</span></a><div><p>${copy}</p>${link("Start a conversation", "contact")}</div></section>`;
const programRows = () =>
  programs
    .map(
      (p) =>
        `<a class="lab-program-row" data-reveal href="${pathFor(`programs/${p.n}`)}"><span class="lab-number">${p.n}</span><div><h3>${p.title}</h3><p>${p.summary}</p></div><small>${p.aud}</small><span class="lab-arrow" aria-hidden="true">↗</span></a>`,
    )
    .join("");
const pillars = () =>
  `<div class="lab-pillars"><article data-reveal>${label("01 / BUILDING EXPERTISE")}<h3>KNOWLEDGE<br>THAT <em>COMPOUNDS.</em></h3><p>Develop and deepen technical skills rooted in the country’s realities, existing know-how, and the needs of future productive enterprises.</p>${link("Explore our programs", "programs")}</article><article data-reveal>${label("02 / DEVELOPING PRODUCTS")}<h3>IDEAS THAT<br>CAN BE <em>MADE HERE.</em></h3><p>Connect engineering development with feasibility and market research to turn prototypes into products viable for manufacturing in Lebanon.</p>${link("Inside the incubator", "projects")}</article></div>`;
const projectPreview = () =>
  `<div class="lab-project-grid"><article class="lab-project" data-reveal><div class="lab-live-media" data-scene="hand"><span class="lab-live-label">EXISTING 3D HAND STUDY / ILLUSTRATION ONLY</span></div><a href="${pathFor("projects/sign-language")}"><span class="lab-label">PROJECT 001 / DOCUMENTATION PENDING</span><h3>Sign Language Project <span>↗</span></h3><p>Technical brief, team, status, and approved project media to be supplied.</p></a></article><article class="lab-project lab-project-next" data-reveal>${media("The next project", "PROJECT MEDIA", "A place for a future documented project, not a completed achievement.")}<a href="${pathFor("contact")}"><span class="lab-label">FROM AN IDEA / TO A PRODUCT</span><h3>Bring a project forward. <span>↗</span></h3><p>Ask about university project incubation and technical development.</p></a></article></div>`;

export const home = () =>
  wrap(
    "home",
    `
<section class="lab-home-hero"><div class="lab-home-copy">${label("INDEPENDENT ENGINEERING LABORATORY / LEBANON")}<h1>BUILD WHAT<br><em>STAYS.</em></h1><p>Technical expertise that accumulates.<br>Products that can be made here.</p><div class="lab-actions">${link("Discover Chronos", "about", true)}${link("Explore programs", "programs")}</div></div><div class="lab-hero-exhibit"><div class="lab-exhibit-label">CH / 001 — EXISTING ROBOTICS STUDY</div><div id="hero-canvas" class="lab-hero-scene"></div><div class="lab-hero-controls"><span>DRAG TO ROTATE</span><div>${["build", "reach", "inspect"].map((p, i) => `<button class="robot-btn${i === 0 ? " selected" : ""}" data-pose="${p}" aria-pressed="${i === 0}">${String(i + 1).padStart(2, "0")} ${p}</button>`).join("")}</div></div></div><div class="lab-home-bottom"><span>BUILT FOR THE WORK THAT LASTS.</span><a href="${pathFor("about")}">WHY CHRONOS? ↗</a><span>01 / EXPERTISE → PRODUCTION</span></div></section>
<div class="lab-discipline-band"><span>ENGINEERING</span><b>+</b><span>RESEARCH</span><b>+</b><span>FABRICATION</span><b>+</b><span>SOFTWARE</span><b>+</b><span>PRODUCT DEVELOPMENT</span></div>
<section class="lab-section lab-editorial">${label("01 / WHY CHRONOS?")}<div class="lab-editorial-grid"><h2 data-reveal>TALENT IS HERE.<br>BUILD THE<br><em>STRUCTURES FOR IT.</em></h2><div><p class="lab-lead">Production begins with a society’s ability to organize its resources.</p><p>Lebanon does not lack human talent or funds. It lacks institutions capable of mobilizing them, accumulating expertise, and investing over the long term.</p><p>When young people leave, knowledge leaves with them. Chronos is building an infrastructure that gives students and their generation a real opportunity to stay and produce here.</p>${link("Why the lab exists", "about")}</div></div></section>
<section class="lab-section lab-tone">${sectionHead("02 / WHAT WE’RE BUILDING", "TWO FOUNDATIONS.<br><em>ONE LONG HORIZON.</em>", "Chronos is more than a training center. Its work builds the technical and product development capacity productive enterprises need to endure.")}${pillars()}</section>
<section class="lab-section">${sectionHead("03 / OUR PROGRAMS", "FIVE WAYS<br><em>INTO THE WORK.</em>", "Programs launch gradually as expertise, equipment, people, and financial resources come together. Ask the team about current availability.")}<div class="lab-program-list">${programRows()}</div></section>
<section class="lab-section lab-tone">${sectionHead("04 / PROJECTS & INCUBATION", "FROM A QUESTION.<br><em>TOWARD A PRODUCT.</em>", "Technical development and economic feasibility belong in the same process.")}${projectPreview()}</section>
<section class="lab-section lab-film"><div>${label("05 / MEET THE LAB")}<h2 data-reveal>THE WORK.<br>THE PEOPLE.<br><em>THE REASON.</em></h2><p>An introduction to Chronos will live here.</p><p class="lab-note">The official film has not been supplied. No unrelated video is substituted.</p></div>${media("Chronos introduction", "OFFICIAL VIDEO", "Video player will be enabled when the approved film is available.")}</section>${cta("BUILD EXPERTISE.<br>BUILD <em>HERE.</em>")}`,
  );

export const programsPage = () =>
  wrap(
    "programs",
    `${head("PROGRAMS", "CONNECTED SKILLS.<br><em>LASTING CAPACITY.</em>", "Five connected programs develop expertise, advance products, and support productive enterprises. Launch is phased as the laboratory’s capacity grows.", link("Explore the Pre-University experience", "programs/01"))}<section class="lab-section lab-program-catalog">${label("THE FIVE PROGRAMS / SELECT TO EXPLORE")}${programs.map((p, i) => `<details class="lab-program"${i === 0 ? " open" : ""}><summary><span class="lab-number">${p.n}</span><h2>${p.title}</h2><span class="lab-program-meta">${p.duration}<small>${p.aud}</small></span><span class="lab-plus" aria-hidden="true">+</span></summary><div class="lab-program-body"><div><p class="lab-lead">${p.theme}</p><p>${p.detail}</p><p class="lab-note">${p.schedule}</p>${link(i === 0 ? "Enter the rover experience" : "Explore this program", `programs/${p.n}`, true)}</div><div class="lab-program-map"><span class="lab-map-number" aria-hidden="true">${p.n}</span>${label("CONNECTED DISCIPLINES")}${p.subjects.map((s) => `<span>${s}</span>`).join("")}</div></div></details>`).join("")}</section><section class="lab-section lab-tone">${sectionHead("A PHASED ROLLOUT", "START WITH A PROJECT.<br><em>GROW AN INSTITUTION.</em>")}<ol class="lab-phases"><li><span>01 / FIRST</span><h3>Pre-University</h3><p>The most immediately actionable program, requiring the lightest equipment and staffing footprint.</p></li><li><span>02 / EXPAND</span><h3>Applied skills & incubation</h3><p>Roll out as funding, equipment, university students, and specialists come together.</p></li><li><span>03 / DEVELOP</span><h3>Products & services</h3><p>Scale with growing expertise, equipment, and ties to productive enterprises.</p></li></ol></section>${cta()}`,
  );

export function programDetail(id) {
  const p = programs.find((p) => p.n === id) || programs[1];
  return wrap(
    "program-detail",
    `${head(`PROGRAM ${p.n}`, `${p.theme.toUpperCase().replace(/\.$/, "")}<em>.</em>`, p.summary, link("All programs", "programs"))}<section class="lab-section lab-detail-grid"><aside>${label(`PROGRAM / ${p.n}`)}<h2>${p.title}</h2><dl class="lab-facts"><div><dt>WHO IT’S FOR</dt><dd>${p.aud}</dd></div><div><dt>FORMAT</dt><dd>${p.duration}</dd></div><div><dt>SCHEDULE / SCOPE</dt><dd>${p.schedule}</dd></div></dl><p class="lab-note">Rollout is phased. Confirm current availability with the team.</p></aside><div><p class="lab-lead" data-reveal>${p.detail}</p>${label("AREAS OF WORK")}<ul class="lab-subjects">${p.subjects.map((s) => `<li>${s}</li>`).join("")}</ul><div class="lab-objective">${label("THE OBJECTIVE")}<p>${p.goal}</p></div>${link("Ask about the program", "contact", true)}</div></section><section class="lab-section lab-tone">${sectionHead("CONNECTED PROGRAMS", "PART OF A<br><em>LARGER FRAMEWORK.</em>")}<div class="lab-program-list">${programs
      .filter((x) => x.n !== p.n)
      .slice(0, 3)
      .map(
        (x) =>
          `<a class="lab-program-row" href="${pathFor(`programs/${x.n}`)}"><span class="lab-number">${x.n}</span><h3>${x.title}</h3><span class="lab-arrow">↗</span></a>`,
      )
      .join("")}</div></section>`,
  );
}

export const projectsPage = (detail = false) =>
  detail
    ? wrap(
        "project-detail",
        `${head("PROJECT / 001", "SIGN LANGUAGE<br><em>PROJECT.</em>", "A project identified in the existing Chronos content. Its technical brief, development stage, team information, and approved media remain to be supplied.")}<section class="lab-section lab-project-profile"><div class="lab-live-media" data-scene="hand"><span class="lab-live-label">ILLUSTRATIVE HAND STUDY / NOT VERIFIED PROJECT HARDWARE</span></div><div>${label("PROJECT RECORD / DOCUMENTATION PENDING")}<h2>AN IDEA.<br><em>A PLACE TO DEVELOP.</em></h2><p>The illustration is an existing interactive engineering study. It does not establish this project’s technical design, performance, or results.</p><dl class="lab-facts">${["Development stage", "Technical description", "Team", "Demonstration media"].map((s) => `<div><dt>${s.toUpperCase()}</dt><dd>To be documented</dd></div>`).join("")}</dl>${link("Discuss a project", "contact", true)}</div></section><section class="lab-section">${media("Project documentation", "PHOTOGRAPHY / VIDEO / 3D", "Reserved for verified project material and permission to publish.")}</section>`,
      )
    : wrap(
        "projects",
        `${head("PROJECTS / INCUBATOR", "AN IDEA IS<br><em>ONLY THE START.</em>", "Research, technical development, and feasibility studies help student projects move toward products that can be manufactured locally.")}<section class="lab-section lab-process-section"><ol class="lab-process">${["IDEA", "RESEARCH", "PROTOTYPE", "PRODUCT"].map((s, i) => `<li data-reveal><span>0${i + 1}</span><strong>${s}</strong><small>${["Define the question", "Investigate what is possible", "Build, test, refine", "Develop for production"][i]}</small></li>`).join("")}</ol><p class="lab-note">A development framework, not a claim that every project has reached production.</p></section><section class="lab-section">${sectionHead("PROJECT RECORDS", "WORK IN<br><em>DEVELOPMENT.</em>", "Only verified project information will be published. Visual and technical records are still being prepared.")}${projectPreview()}</section><section class="lab-section lab-tone lab-film"><div>${label("INSIDE ENGINEERING")}<h2 data-reveal>UNDERSTAND<br>THE <em>ASSEMBLY.</em></h2><p>The existing drive study demonstrates mechanical relationships. It is an illustrative exhibit, not a manufactured Chronos product.</p><button class="lab-link explode-btn" aria-pressed="false">Explode assembly <span>↗</span></button></div><div class="lab-live-media" data-scene="drive"><span class="lab-live-label">EXISTING DRIVE STUDY / LIVE 3D</span></div></section>${cta("MOVE AN IDEA<br><em>FORWARD.</em>")}`,
      );

export const spacePage = () =>
  wrap(
    "space",
    `${head("THE SPACE", "A PLACE FOR<br><em>PRODUCTIVE WORK.</em>", "Shared tools, workspace, and technical knowledge support hands-on training and product development. The confirmed inventory and operating schedule will be published when available.")}<section class="lab-section lab-space-overview">${media("Inside the laboratory", "REAL LAB PHOTOGRAPHY / ENVIRONMENT", "Space reserved for approved photographs or a future 3D laboratory environment.")}<div class="lab-space-caption"><span>EXPERIMENT / FABRICATE / ASSEMBLE / TEST</span><p>A working environment for electronics, design, fabrication, and assembly.</p></div></section><section class="lab-section lab-tone">${sectionHead("EQUIPMENT & TOOLS", "THE INFRASTRUCTURE<br><em>BEHIND THE WORK.</em>", "The categories below are illustrative. Inventory, quantities, specifications, and access requirements remain unconfirmed.")}<div class="lab-filter" id="equipment-filters" role="group" aria-label="Equipment categories">${["All", "Fabrication", "Electronics", "Robotics", "Digital"].map((s, i) => `<button data-filter="${s}" class="${i === 0 ? "selected" : ""}" aria-pressed="${i === 0}">${s === "All" ? "All categories" : s}</button>`).join("")}</div><div class="lab-equipment-grid" id="equipment-grid">${equipment.map(([cat, name], i) => `<article class="equip-card lab-equipment" data-cat="${cat}"><span class="lab-label">${String(i + 1).padStart(2, "0")} / ${cat.toUpperCase()}</span><h3>${name}</h3><p>Inventory and specifications pending.</p><details><summary>Access & specifications</summary><p>Equipment models, quantities, safety requirements, and access terms must be confirmed by the lab.</p></details></article>`).join("")}</div></section><section class="lab-section lab-film"><div>${label("EXISTING ELECTRONICS STUDY")}<h2 data-reveal>LOOK CLOSER.<br><em>ASK HOW IT WORKS.</em></h2><p>An interactive electronics concept retained from the existing site. It does not represent a confirmed item in the equipment inventory.</p><span class="lab-note">Drag to rotate. Arrow keys and + / − work when focused.</span></div><div class="lab-live-media" id="space-visual"></div></section><section class="lab-section lab-tone lab-access"><div>${label("AVAILABILITY")}<h2>OPENING HOURS<br><em>TO BE CONFIRMED.</em></h2><p>Public hours and live availability are not published yet.</p><p class="lab-status">NO LIVE SCHEDULE CONNECTED</p></div><div>${label("ACCESS / RESERVATIONS")}<h2>PLAN YOUR<br><em>WORK AT THE LAB.</em></h2><p>Choose the type of access you would like to discuss. This preview does not reserve equipment or workspace.</p><div class="lab-reservation"><label for="access-kind">What would you like to use?</label><select id="access-kind"><option>Shared workspace</option><option>Equipment access</option></select><label for="access-date">Preferred date (planning only)</label><input id="access-date" type="date" aria-describedby="access-preview-note"><p class="lab-note" id="access-preview-note">A date preference does not indicate availability.</p><button class="lab-link" id="access-preview" type="button">Preview access request <span>↗</span></button><p id="access-result" role="status" hidden></p></div>${link("Ask the team about access", "contact")}</div></section>`,
  );

const serviceItems = [
  ["Software development", "Software tools and tailored digital systems."],
  ["Mechanical design", "Machine and mechanical component design."],
  ["Electronics & robotics", "Electronic and robotic systems engineering."],
  [
    "Custom engineering",
    "Technical solutions shaped by the needs of businesses and factories.",
  ],
  [
    "Product development support",
    "Technical development, shared research capacity, and infrastructure for productive enterprises.",
  ],
];
export const servicesPage = () =>
  wrap(
    "services",
    `${head("ENGINEERING / SERVICES", "EXPERTISE.<br><em>PUT TO WORK.</em>", "Technical work connects the lab’s team and students to real business challenges. Service revenue is reinvested into the laboratory’s infrastructure.")}<section class="lab-section"><div class="lab-service-audiences"><article data-reveal>${label("01 / INDIVIDUALS & TEAMS")}<h2>DEVELOP<br>YOUR <em>IDEA.</em></h2><p>Discuss engineering assistance, prototyping guidance, software-related work, and technical consultation.</p>${link("Discuss your needs", "contact")}</article><article data-reveal>${label("02 / BUSINESSES & INSTITUTIONS")}<h2>STRENGTHEN<br>YOUR <em>CAPACITY.</em></h2><p>Software, mechanical design, electronic and robotic systems, custom engineering, and product development support.</p>${link("Discuss a technical brief", "contact")}</article></div></section><section class="lab-section lab-tone">${sectionHead("FIELDS OF WORK", "ENGINEERING,<br><em>IN CONTEXT.</em>", "Scope and availability depend on the team’s confirmed expertise and the laboratory’s operational stage.")}<div class="lab-service-list">${serviceItems.map(([name, copy], i) => `<details data-reveal><summary><span class="lab-number">0${i + 1}</span><h3>${name}</h3><span class="lab-plus">+</span></summary><div><p>${copy}</p><p>Define the technical need, constraints, and intended use with the team before agreeing a scope.</p>${link("Start with a brief", "contact")}</div></details>`).join("")}</div></section>${cta("A REAL CHALLENGE.<br><em>A SHARED BRIEF.</em>", "Tell us what you need to develop, test, or improve.")}`,
  );

export const aboutPage = () =>
  wrap(
    "about",
    `${head("OUR STORY", "BUILT AROUND TIME.<br><em>NOT A MOMENT.</em>", "Expertise compounds when people can commit to work that endures. That is the relationship with time behind the name Chronos.")}<nav class="lab-chapter-nav" aria-label="Story chapters">${[
      ["why", "Why Chronos"],
      ["building", "What we’re building"],
      ["expertise", "Expertise"],
      ["products", "Products"],
      ["difference", "Our approach"],
      ["people", "Our people"],
    ]
      .map(([id, name]) => `<a href="#${id}" data-jump="${id}">${name}</a>`)
      .join(
        "",
      )}</nav><section class="lab-section lab-editorial" id="why">${label("01 / WHY CHRONOS?")}<div class="lab-editorial-grid"><h2 data-reveal>PRODUCTION<br>REQUIRES<br><em>INSTITUTIONS.</em></h2><div><p class="lab-lead">The problem is not a lack of human talent or funds, but the absence of frameworks capable of organizing them for the long haul.</p><p>Lebanon’s prevailing economic and social model drives young people abroad and consumes the remittances they send back. Expertise accumulates in universities, then leaves with graduates. Money fuels consumption and imports instead of compounding productive capacity.</p><p>Academic programs often prepare students for economies abroad. Families fund departure, and young people inherit a narrow idea of success. Meanwhile, local productive enterprises face high costs, shortages of skilled talent, and inadequate technical and R&D infrastructure.</p><p>Before capital or labor, production is a society’s ability to organize its resources, accumulate expertise, and build institutions that can confront and reshape reality.</p></div></div></section><section class="lab-section lab-tone" id="building">${sectionHead("02 / WHAT WE’RE BUILDING", "AN INSTITUTION<br><em>THAT CAN ENDURE.</em>", "Chronos is part of a broader initiative to establish and strengthen productive enterprises in Lebanon. Long-term commitment by the people building it allows knowledge to compound and work to continue.")}${pillars()}</section><section class="lab-section lab-editorial" id="expertise">${label("03 / BUILDING EXPERTISE")}<div class="lab-editorial-grid"><h2 data-reveal>WHAT KIND<br>OF ECONOMY<br><em>DO WE WANT?</em></h2><div><p class="lab-lead">A curriculum is never merely a collection of technical facts.</p><p>Chronos develops expertise rooted in the realities of Lebanon: existing pockets of know-how, factors of production, viable export opportunities, and the needs of tomorrow’s productive enterprises.</p><p>Where knowledge exists, structured hands-on programs deepen it. Where vital expertise is missing, the lab works to develop it so it can later be taught.</p>${link("The five programs", "programs")}</div></div></section><section class="lab-section lab-tone lab-editorial" id="products">${label("04 / DEVELOPING PRODUCTS")}<div class="lab-editorial-grid"><h2 data-reveal>DESIGN FOR<br><em>THE REAL WORLD.</em></h2><div><p class="lab-lead">Technical development and economic feasibility begin together.</p><p>University projects are developed with energy costs, production costs, materials, local industrial capacity, and accessible markets in mind from day one.</p><p>Mentorship and equipment are only part of the infrastructure. Feasibility and market studies, support for company formation, and connections to markets and investors help guide the transition from prototype to product. Continued applied research reduces R&D costs for productive enterprises.</p>${link("Project incubation", "programs/03")}</div></div></section><section class="lab-section lab-difference" id="difference">${sectionHead("05 / WHAT MAKES CHRONOS DIFFERENT", "EXPERTISE TIED<br><em>TO REAL POSSIBILITIES.</em>")}<p class="lab-lead" data-reveal>The lab is not simply a technical space or training center. It connects the development of expertise to the country’s real needs and what is practically achievable.</p><div class="lab-three-notes"><p>Work from existing resources and real constraints.</p><p>Develop products that can be manufactured locally.</p><p>Build productive capacity that lasts beyond a single project.</p></div></section><section class="lab-section lab-tone" id="people">${sectionHead("06 / OUR PEOPLE", "DIFFERENT DISCIPLINES.<br><em>A SHARED COMMITMENT.</em>", "The founding team brings engineering and software work into one institution. Portraits and verified LinkedIn links will be added when supplied.")}<div class="lab-people">${people
      .map(
        ([name, role, bio]) =>
          `<article data-reveal><div class="lab-portrait" role="img" aria-label="Portrait pending for ${name}"><span aria-hidden="true">${name
            .split(" ")
            .map((w) => w[0])
            .slice(0, 2)
            .join(
              "",
            )}</span><small>PORTRAIT PENDING</small></div><h3>${name}</h3><p class="lab-person-role">${role}</p><p>${bio}</p></article>`,
      )
      .join(
        "",
      )}</div></section>${cta("BUILD SOMETHING<br><em>THAT LASTS.</em>")}`,
  );

export const contactPage = () =>
  wrap(
    "contact",
    `${head("CONTACT", "START WITH<br><em>A CONVERSATION.</em>", "A program, a project, a technical question, or a collaboration. Tell the team what you have in mind.")}<section class="lab-section lab-contact-grid"><div>${label("CHRONOS LAB / LEBANON")}<h2>THE NEXT<br><em>CONNECTION.</em></h2><p>Official address, public email, telephone, and social links are pending confirmation.</p><p class="lab-note">This prototype composes an inquiry you can copy. It does not send messages or confirm bookings. No contact details have been invented.</p></div><form id="contact-form" class="lab-form"><div><label for="name">Your name</label><input id="name" name="name" autocomplete="name" required placeholder="Full name"></div><div><label for="email">Your email</label><input id="email" name="email" type="email" autocomplete="email" required placeholder="you@example.com"></div><div class="lab-full"><label for="topic">What would you like to discuss?</label><select id="topic" name="topic"><option>General inquiry</option><option>Academic programs</option><option>Project incubation</option><option>Using the lab / reservation</option><option>Business / technical services</option></select></div><div class="lab-full"><label for="message">Your message</label><textarea id="message" name="message" rows="5" required placeholder="Describe your question, project, or technical need."></textarea></div><div class="lab-full"><button class="lab-link lab-link-primary" type="submit">Copy inquiry <span>↗</span></button><p class="lab-note">Copies to your clipboard. Nothing is sent.</p></div></form></section>`,
  );

export const notFoundPage = () =>
  wrap(
    "not-found",
    head(
      "404",
      "PAGE NOT<br><em>FOUND.</em>",
      "The page you asked for doesn’t exist, or it has moved.",
      link("Back to the home page", "home", true),
    ),
  );
