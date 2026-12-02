// AI search: llms.txt summarises the site from the same data as the pages.
import { programs } from "../../src/data/site-content.js";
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
  expect(text).not.toMatch(/@|\+961|\bphone:/i);
});
