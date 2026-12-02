// Lighthouse CI: performance, accessibility, best practices and SEO for the
// main pages. Phase 3 only warns; phase 8 turns the budgets into errors.
module.exports = {
  ci: {
    collect: {
      startServerCommand: "node scripts/serve.mjs dist --port 4175",
      startServerReadyPattern: "Serving",
      url: [
        "http://127.0.0.1:4175/",
        "http://127.0.0.1:4175/programs/",
        "http://127.0.0.1:4175/programs/pre-university/",
        "http://127.0.0.1:4175/about/",
      ],
      numberOfRuns: 1,
      settings: {
        chromeFlags: "--headless=new --no-sandbox",
        // Mobile, as Google ranks; throttled like a mid-range phone.
        formFactor: "mobile",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 0.9 }],
        "categories:accessibility": ["warn", { minScore: 0.9 }],
        "categories:best-practices": ["warn", { minScore: 0.9 }],
        "categories:seo": ["warn", { minScore: 0.95 }],
      },
    },
    // Reports stay on this machine (or in the CI run's artifacts).
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
