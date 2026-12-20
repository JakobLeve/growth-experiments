import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://tools.jakobleve.com",
  output: "static",
  // WRANGLER_CONFIG points to a local production config with real ids (see README).
  adapter: cloudflare({ configPath: process.env.WRANGLER_CONFIG }),
  integrations: [react()],
});
