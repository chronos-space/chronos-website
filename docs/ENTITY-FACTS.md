# Chronos: entity facts

The single source for how Chronos is named and described, its public facts, and the exact address of every profile. The website's structured data and `llms.txt`, the Google Business Profile, LinkedIn, X and every directory listing copy from here, word for word. Search engines and AI assistants trust facts that several sources state the same way; a fact that differs between two places weakens both.

Change a fact here first, then everywhere it's used (the "Used in" column).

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

Use these exact texts. Don't paraphrase them per platform: the repetition is the point.

**Tagline** (LinkedIn tagline, X bio's first line):

> Engineering lab and startup incubator in Beirut, Lebanon. Build what stays.

**One line** (bios, directory summaries; 151 characters):

> Chronos is an engineering lab and startup incubator in Beirut, Lebanon: products that solve real problems, made in Lebanon for local and export markets.

**Full** (Google Business Profile, LinkedIn "About", Crunchbase, Kompass; under 750 characters):

> Chronos is an engineering lab and startup incubator in Beirut, Lebanon. It incubates startups that solve real-life problems, starting with Lebanon's, and develops products made in Lebanon for local and export markets.
>
> It helps students build their projects, from the Pre-University Program for grades 11–12 to university projects it develops into viable products, and trains university students and graduates in applied skills. It also offers engineering, software and 3D printing services to individuals, businesses and institutions.
>
> The lab is a working environment for electronics, design, fabrication and assembly.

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
| Tagline                 | Build what stays.                                                                                                                     | ✅              | Yes                                                                                                                                  | Profiles, the brand kit                                                         |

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
