# Chronos: entity facts

The single source for how Chronos is named and described, its public facts, and the exact address of every profile. The website's structured data and `llms.txt`, the Google Business Profile, LinkedIn, X and every directory listing copy from here, word for word. Search engines and AI assistants trust facts that several sources state the same way; a fact that differs between two places weakens both.

Change a fact here first, then everywhere it's used (the "Used in" column). The name and the descriptions are the exception: they live in `src/data/identity.js` (see below).

**Status:** ✅ confirmed by the owners · ❓ to confirm · 🔒 not public.

## The name

|                           |                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Name**                  | **Chronos**                                                                                                         |
| **How it's written**      | "Chronos" in text, titles and metadata. Only the logo sets it in capitals (CHRONOS)                                 |
| **Alternate name**        | "Chronos Lab": only as `alternateName` in structured data, so a search for it finds the site. Never in visible text |
| **Never**                 | "CHRONOS LAB", "Chronos lab", "Chronos Space", "Chronos Leb", "Kronos"                                              |
| **Website**               | `https://chronosleb.com/` (canonical; `www` redirects here)                                                         |
| **ID in structured data** | `https://chronosleb.com/#organization`                                                                              |

## Descriptions

Use these exact texts. Don't paraphrase them per platform: the repetition is the point. They are written once, in `src/data/identity.js`, which the site itself reads; to change them, edit that file and run `npm run facts`, which rewrites this section (a test fails until it's run). Then update the profiles listed under "Profiles" by hand.

<!-- identity:start (written by npm run facts from src/data/identity.js) -->

**Name:** Chronos. **Alternate name** (structured data only): Chronos Lab.

**Tagline** (LinkedIn tagline, X bio's first line; 103 characters, at most 120):

> Lebanese engineering lab and startup incubator. Accumulating time and effort into a productive society.

**One line** (bios, directory summaries, the home page's description; 144 characters, at most 160):

> Chronos is a Lebanese engineering lab that incubates projects, startups and initiatives, accumulating time and effort into a productive society.

**Full** (Google Business Profile, LinkedIn "About", Crunchbase, Kompass, llms.txt; 724 characters, at most 750):

> Chronos is a Lebanese engineering lab and startup incubator in Beirut, with a social purpose: accumulating time and effort into a productive society. Lebanon does not lack talent; it lacks institutions that let expertise compound instead of leaving.
>
> Chronos incubates Lebanese projects, startups and initiatives that solve real problems, starting with Lebanon's, and develops products made in Lebanon for local and export markets. It helps students build their projects, from the Pre-University Program for grades 11–12 to university projects, trains graduates in applied skills, and offers engineering, software and 3D printing services.
>
> The lab is a working environment for electronics, design, fabrication and assembly.

<!-- identity:end -->

## Facts

Structured data may only state a fact once the site shows it (AGENTS.md). "On the site" says whether that's true yet.

| Fact                                | Value                                                                                                                                                                                                  | Status                      | On the site                                                            | Used in                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| What it is                          | An engineering lab and startup incubator                                                                                                                                                               | ✅                          | Yes: the home page's title, Programs, Product Development and Projects | Everywhere                                                                                                                   |
| Type (schema.org)                   | `Organization`, with `additionalType` Wikidata's "business incubator" (`Q1132207`); not `EducationalOrganization`, since teaching is one part of the work                                              | ✅                          | n/a                                                                    | `src/data/seo.js`                                                                                                            |
| Legal form                          | Registered in Lebanon as a mutual society (مؤسسة تعاضدية)                                                                                                                                              | ✅ public (2026-12-09)      | Yes (Contact, "What is Chronos?")                                      | Contact, llms.txt (`LEGAL_FORM` in `identity.js`). LinkedIn says _Partnership_ and Crunchbase _for-profit_: check they match |
| City                                | Beirut, Lebanon                                                                                                                                                                                        | ✅                          | Yes (Contact page, every footer)                                       | Business Profile, profiles, structured data                                                                                  |
| Street address                      | `VFWM+H44, Makdisi, Beirut` (a plus code and the street, as the Google Business Profile writes it)                                                                                                     | ✅ public (2026-12-08)      | Yes (Contact page, every footer, linked to Google Maps)                | Business Profile, 5index, Kompass, Contact page, structured data (`streetAddress`, `hasMap`), llms.txt                       |
| Opening hours                       | None for now                                                                                                                                                                                           | 🔒 for now                  | No                                                                     | Business Profile, Contact page                                                                                               |
| Visits                              | By appointment                                                                                                                                                                                         | ✅ (2026-12-09)             | Yes (The space)                                                        | The space, llms.txt (`VISITS` in `identity.js`), Business Profile                                                            |
| Languages                           | English, Arabic and French                                                                                                                                                                             | ✅ (2026-12-09)             | Yes (Contact)                                                          | Contact, llms.txt, structured data (`knowsLanguage`; `LANGUAGES` in `identity.js`)                                           |
| Founded                             | December 2026                                                                                                                                                                                          | ✅                          | Yes (Our story, "Chronos at a glance")                                 | Our story, Business Profile ("opening date"), Crunchbase, structured data (`foundingDate`, `foundingLocation`), llms.txt     |
| Email                               | `team@chronosleb.com`                                                                                                                                                                                  | ✅ public                   | Yes (Contact page, every footer)                                       | Footer, Contact page, profiles, structured data (`contactPoint`)                                                             |
| Phone / WhatsApp                    | `+961 71 170 226`                                                                                                                                                                                      | ✅ public                   | Yes (Contact page, every footer)                                       | Business Profile, Contact page, structured data                                                                              |
| Founders                            | To be decided                                                                                                                                                                                          | ❓                          | No (Our story says "the founding team" for all nine)                   | `founder` in structured data, Crunchbase                                                                                     |
| Team                                | The nine people on Our story (`src/data/people.js`)                                                                                                                                                    | ✅ names public             | Yes                                                                    | Our story; structured data on Our story (`Person`, name and role, `memberOf` Chronos)                                        |
| Incubation                          | Incubates startups that solve real-life problems, starting with Lebanon's, with products made in Lebanon for local and export markets                                                                  | ✅                          | Partly (Product Development: incubation and new enterprises)           | Descriptions, Business Profile, Crunchbase                                                                                   |
| Student projects                    | Helps students build their projects, from pre-university to university                                                                                                                                 | ✅                          | Yes (Pre-University, Product Development)                              | Descriptions                                                                                                                 |
| Services                            | Engineering, software and 3D printing, for individuals, businesses and institutions                                                                                                                    | ✅                          | Partly (Services, Consulting; printing only as a program skill)        | Descriptions, Business Profile services                                                                                      |
| Programs                            | Pre-University Program, Applied Skills Training, Product Development, Consulting and Engineering Services (`src/data/programs.js`)                                                                     | ✅                          | Yes                                                                    | Everywhere                                                                                                                   |
| Where each program stands           | Engineering services open now; the Pre-University Program starts in late December 2026; Applied Skills Training and Product Development in early 2027                                                  | ✅ (2026-12-09)             | Yes (home, program pages: `status` in `programs.js`)                   | Home, program pages, llms.txt, Coming soon. Change it the day it stops being true                                            |
| Pre-University schedule and sign-up | Saturdays and Sundays, 3 hours each day, for 8 weeks; no experience needed; teams choose one of three rover projects and finish with a competition; sign-up form `https://forms.gle/1hCwYbcWiopLQEg56` | ✅ (2026-12-09)             | Partly (llms.txt; the page's facts box and questions: the UI session)  | `programs.js`, `questions.js`, llms.txt, Business Profile services                                                           |
| Prices                              | Not public                                                                                                                                                                                             | 🔒 (the owners, 2026-12-09) | No                                                                     | Nowhere: questions say "ask the team" at most                                                                                |
| What the lab works with             | Electronics, design, fabrication and assembly                                                                                                                                                          | ✅                          | Yes (The space)                                                        | Descriptions, `knowsAbout` (`FIELDS` in `identity.js`)                                                                       |
| Equipment                           | 3 Bambu Lab A1 Combo 3D printers, 7 soldering stations, educational rovers, electronics and hand tools                                                                                                 | ✅ (2026-12-09)             | Yes (The space: `equipment.js`)                                        | The space, llms.txt, Business Profile                                                                                        |
| First project                       | Sign Language Project: a glove that translates Lebanese Sign Language. Chronos-initiated, started by the team in mid-2026, a working prototype                                                         | ✅ (2026-12-09)             | Yes (Sign Language, Projects, Product Development)                     | Those pages, Business Profile, project records (roadmap item 6)                                                              |
| Disciplines taught                  | Mechanical, electrical and electromechanical engineering, programming, architecture and civil engineering, media                                                                                       | ✅                          | Yes (Applied Skills)                                                   | `knowsAbout` (`FIELDS` in `identity.js`)                                                                                     |
| Motto                               | Build what stays.                                                                                                                                                                                      | ✅                          | Yes                                                                    | Profiles, the brand kit                                                                                                      |

## Profiles

One URL per profile, exactly as written here, in every link and in `sameAs`. The site's are in `src/data/identity.js`: `PROFILES`, which the footer links, and `LISTINGS` (directories such as Crunchbase). Structured data lists both in `sameAs`, and a test checks they match this table.

| Where                        | URL                                                    | Status                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Website                      | `https://chronosleb.com/`                              | ✅ live                                                                                                                                                                                 |
| LinkedIn                     | `https://www.linkedin.com/company/chronosleb/`         | ✅ live; domain verification and team positions to do                                                                                                                                   |
| X                            | `https://x.com/chronosleb`                             | ✅ live; header image to upload                                                                                                                                                         |
| GitHub                       | `https://github.com/chronos-space`                     | ✅ live, named "Chronos"                                                                                                                                                                |
| Google Business Profile      | —                                                      | 🔄 created 2026-12-08; not shown until verified (video). Add its URL here once live                                                                                                     |
| Instagram, Facebook, YouTube | —                                                      | ⬜ none yet                                                                                                                                                                             |
| Crunchbase                   | `https://www.crunchbase.com/organization/chronos-55f7` | ✅ live (2026-12-07); logo to upload; in structured data (`sameAs`), not in the footer                                                                                                  |
| F6S                          | `https://www.f6s.com/company/chronos-lab`              | ✅ live (2026-12-08), shown as "Chronos" (the address says chronos-lab because another company has "chronos"); logo to upload; F6S keeps new pages out of search until they're complete |
| StartupBlink                 | —                                                      | ⏳ submitted 2026-12-08, pending their review                                                                                                                                           |
| 5index                       | —                                                      | ⏳ submitted 2026-12-08; 5index contacts us to activate it                                                                                                                              |
| Kompass Lebanon              | —                                                      | ⬜ possible now that the address is public (account made 2026-12-07)                                                                                                                    |

## People

| Person      | How the name is written | Never       | Personal site                                                   | LinkedIn                                   | Linked from                                                                                                    |
| ----------- | ----------------------- | ----------- | --------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Rami Kronbi | Rami Kronbi             | Rami Kronby | `https://ramikronbi.com/` (ID `https://ramikronbi.com/#person`) | `https://www.linkedin.com/in/rami-kronbi/` | Our story (his name), structured data; ramikronbi.com links back (About, home) and names Chronos in `worksFor` |

Add each team member here once they agree to be linked: their name as they write it, their LinkedIn URL and any personal site. The site reads the links from `personalSites` in `src/data/people.js`.

## Pictures

From the brand kit ([chronos-space/brand](https://github.com/chronos-space/brand)):

| Use                        | File                                                              |
| -------------------------- | ----------------------------------------------------------------- |
| Profile picture everywhere | `logo/icons/avatar-dark-1024.png`                                 |
| Logo in structured data    | `https://chronosleb.com/icon-512.png` (`logo/icons/icon-512.png`) |
| Covers and banners         | `templates/` (LinkedIn page, X, Facebook, YouTube, GitHub)        |
