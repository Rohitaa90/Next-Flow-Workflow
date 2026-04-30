import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: "proj_xiqwpwhvtunracjgqhvt",
  logLevel: "log",
  maxDuration: 300,
  dirs: ["src/triggers"],
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minDelayInMs: 1000,
      maxDelayInMs: 10000,
      factor: 2,
    },
  },
  build: {
    external: [],
  },
});
