const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "https://main16012026.github.io/a-it-bitrix24-demo/",
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  }
});
