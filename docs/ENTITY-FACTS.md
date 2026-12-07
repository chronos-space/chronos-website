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

**Tagline** (LinkedIn tagline, X bio's first line; 104 characters, at most 120):

> Engineering lab and startup incubator in Beirut. Accumulating time and effort into a productive society.

**One line** (bios, directory summaries, the home page's description; 155 characters, at most 160):

> Chronos is an engineering lab in Beirut that incubates Lebanese projects, startups and initiatives, accumulating time and effort into a productive society.

**Full** (Google Business Profile, LinkedIn "About", Crunchbase, Kompass, llms.txt; 725 characters, at most 750):

> Chronos is an engineering lab and startup incubator in Beirut, Lebanon, with a social purpose: accumulating time and effort into a productive society. Lebanon does not lack talent; it lacks institutions that let expertise compound instead of leaving.
>
> Chronos incubates Lebanese projects, startups and initiatives that solve real problems, starting with Lebanon's, and develops products made in Lebanon for local and export markets. It helps students build their projects, from the Pre-University Program for grades 11–12 to university projects, trains graduates in applied skills, and offers engineering, software and 3D printing services.
>
> The lab is a working environment for electronics, design, fabrication and assembly.

<!-- identity:end -->

## Facts

Structured data may only state a fact once the site shows it (AGENTS.md). "On the site" says whether that's true yet.

| Fact                    | Value                                                                                                                                 | Status          | On the site                                                                                                                          | Used in                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| What it is              | An engineering lab and startup incubator                                                                                              | ✅              | Partly: the site says "laboratory", "University Project Incubation" and "new productive enterprises", never "startup" or "incubator" | Everywhere                                                                      |
| Type (schema.org)       | `EducationalOrganization`                                                                                                             | ✅              | n/a                                                                                                                                  | `src/data/seo.js`                                                               |
| City                    | Beirut, Lebanon                                                                                                                       | ✅              | Not yet (only "Lebanon")                                                                                                             | Business Profile, profiles, structured data                                     |
| Street address          | Visitors are welcome; the address stays private until the owners approve the public launch                                            | 🔒 for now      | No                                                                                                                                   | Business Profile, Contact page, structured data                                 |
| Opening hours           | None for now                                                                                                                          | 🔒 for now      | No                                                                                                                                   | Business Profile, Contact page                                                  |
| Founded                 | December 2026                                                                                                                         | ✅              | Not yet                                                                                                                              | Business Profile ("opening date"), Crunchbase, structured data (`foundingDate`) |
| Email                   | `team@chronosleb.com`                                                                                                                 | ✅ public       | Not yet                                                                                                                              | Footer, Contact page, profiles, structured data (`contactPoint`)                |
| Phone / WhatsApp        | `+961 71 170 226`                                                                                                                     | ✅ public       | Not yet                                                                                                                              | Business Profile, Contact page, structured data                                 |
| Founders                | To be decided                                                                                                                         | ❓              | No                                                                                                                                   | `founder` in structured data, Crunchbase                                        |
| Team                    | The nine people on Our story (`src/data/people.js`)                                                                                   | ✅ names public | Yes                                                                                                                                  | Our story; `member` in structured data once their profiles are linked           |
| Incubation              | Incubates startups that solve real-life problems, starting with Lebanon's, with products made in Lebanon for local and export markets | ✅              | Partly (Product Development: incubation and new enterprises)                                                                         | Descriptions, Business Profile, Crunchbase                                      |
| Student projects        | Helps students build their projects, from pre-university to university                                                                | ✅              | Yes (Pre-University, Product Development)                                                                                            | Descriptions                                                                    |
| Services                | Engineering, software and 3D printing, for individuals, businesses and institutions                                                   | ✅              | Partly (Services, Consulting; printing only as a program skill)                                                                      | Descriptions, Business Profile services                                         |
| Programs                | Pre-University Program, Applied Skills Training, Product Development, Consulting and Engineering Services (`src/data/programs.js`)    | ✅              | Yes                                                                                                                                  | Everywhere                                                                      |
| What the lab works with | Electronics, design, fabrication and assembly                                                                                         | ✅              | Yes (The space)                                                                                                                      | Descriptions, `knowsAbout`                                                      |
| Disciplines taught      | Mechanical, electrical and electromechanical engineering, programming, architecture and civil engineering, media                      | ✅              | Yes (Applied Skills)                                                                                                                 | `knowsAbout`                                                                    |
| Motto                   | Build what stays.                                                                                                                     | ✅              | Yes                                                                                                                                  | Profiles, the brand kit                                                         |

## Profiles

One URL per profile, exactly as written here, in every link and in `sameAs`.

| Where                        | URL                                            | Status                                       |
| ---------------------------- | ---------------------------------------------- | -------------------------------------------- |
| Website                      | `https://chronosleb.com/`                      | ✅ live                                      |
| LinkedIn                     | `https://www.linkedin.com/company/chronosleb/` | 🔄 being set up                              |
| X                            | `https://x.com/chronosleb`                     | 🔄 being set up                              |
| GitHub                       | `https://github.com/chronos-space`             | ✅ live; display name to change to "Chronos" |
| Google Business Profile      | —                                              | ⬜ to create                                 |
| Instagram, Facebook, YouTube | —                                              | ⬜ none yet                                  |
| Crunchbase                   | —                                              | ⬜ to create                                 |
| Kompass Lebanon              | —                                              | ⬜ to create                                 |

## People

| Person      | How the name is written | Never       | Personal site                                                   |
| ----------- | ----------------------- | ----------- | --------------------------------------------------------------- |
| Rami Kronbi | Rami Kronbi             | Rami Kronby | `https://ramikronbi.com/` (ID `https://ramikronbi.com/#person`) |

Add each team member here once they agree to be linked: their name as they write it, their LinkedIn URL and any personal site.

## Pictures

From the brand kit ([chronos-space/brand](https://github.com/chronos-space/brand)):

| Use                        | File                                                              |
| -------------------------- | ----------------------------------------------------------------- |
| Profile picture everywhere | `logo/icons/avatar-dark-1024.png`                                 |
| Logo in structured data    | `https://chronosleb.com/icon-512.png` (`logo/icons/icon-512.png`) |
| Covers and banners         | `templates/` (LinkedIn page, X, Facebook, YouTube, GitHub)        |
