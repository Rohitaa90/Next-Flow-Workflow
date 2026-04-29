import { TriggerConfig } from "@trigger.dev/sdk/v3";

export const config: TriggerConfig = {
  project: "galaxy-ai",
  logLevel: "log",
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minDelayInMs: 1000,
      maxDelayInMs: 10000,
      factor: 2,
    },
  },
  triggerUrl: process.env.TRIGGER_URL || "http://localhost:3030",
};
