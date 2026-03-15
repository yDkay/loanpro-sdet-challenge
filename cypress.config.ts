import { defineConfig } from "cypress";

export default defineConfig({
  // Generates a single self-contained HTML report with all test results
  reporter: "cypress-mochawesome-reporter",
  reporterOptions: {
    reportDir: "cypress/results",
    overwrite: true,
    html: true,
    json: true,
    // Embeds screenshots directly into the HTML so the report is a single shareable file
    inlineAssets: true,
    // Adds pass/fail/pending pie charts to the report header
    charts: true,
    reportPageTitle: "LoanPro SDET Challenge - Test Report",
  },

  e2e: {
    baseUrl: "http://localhost:3000/dev",
    supportFile: "cypress/support/e2e.ts",
    specPattern: "cypress/e2e/**/*.cy.ts",

    // Registers the mochawesome reporter plugin
    setupNodeEvents(on) {
      require("cypress-mochawesome-reporter/plugin")(on);
    },

    // Prevents Cypress from restarting tests on every file save during interactive mode
    watchForFileChanges: false,

    // Enables the "Run All Specs" button in the Cypress UI for running the full suite at once
    experimentalRunAllSpecs: true,

    // Retries failing tests up to 2 times in CI to account for transient API/container timing issues
    retries: { runMode: 2, openMode: 0 },

    // Bumped from 4s default to give the Docker container more room in slower CI environments
    defaultCommandTimeout: 10000,

    // Bumped from 5s default since the first request after container startup can be slow
    requestTimeout: 10000,

    // Explicit default; the entire suite is cy.request() calls so response time matters
    responseTimeout: 30000,

    // No UI to record; pure API testing
    video: false,
    screenshotOnRunFailure: false,

    // Ensures clean reports and artifacts on every run
    trashAssetsBeforeRuns: true,
  },
});
