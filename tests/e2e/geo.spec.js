// AI search: llms.txt summarises the site from the same data as the pages.
import { EMAIL, PHONE } from "../../src/data/identity.js";
import { programs } from "../../src/data/programs.js";
import { ROUTES } from "../site.js";
import { expect, test } from "./helpers.js";

test("llms.txt names Chronos, links every program, and invents nothing", async ({
  request,
}) => {
  const response = await request.get("/llms.txt");
  expect(response.status()).toBe(200);
  const text = await response.text();
  expect(text).toMatch(/^# Chronos\n\n> /);
  for (const p of programs) {
    const route = ROUTES.find((r) => r.program === p.n);
    expect(text).toContain(`[${p.title}](`);
    expect(text).toContain(`${route.path})`);
    expect(text).toContain(p.aud);
  }
  for (const name of ["about", "projects", "space", "services", "contact"])
    expect(text).toContain(`${ROUTES.find((r) => r.name === name).path})`);
  // The only contact details are the public ones (src/data/identity.js).
  expect(text).toContain(EMAIL);
  expect(text).toContain(PHONE);
  expect(text).toContain("Founded December 2026 in Beirut, Lebanon.");
  expect(text).toContain("Address: VFWM+H44, Makdisi, Beirut, Lebanon.");
  // Facts instead of hedges (SEO-GEO roadmap, item 2): where each program
  // stands, how to visit, and what the lab has.
  for (const p of programs) expect(text).toContain(p.status);
  expect(text).toContain("Visits to the lab are by appointment.");
  expect(text).toMatch(/^In the lab: 3 Bambu Lab A1 Combo 3D printers, /m);
  expect(text).not.toMatch(
    /launch(es)? gradually|will be published|to be confirmed/i,
  );
  expect(text.replaceAll(EMAIL, "").replaceAll(PHONE, "")).not.toMatch(
    /@|\+961|\bphone:/i,
  );
});
