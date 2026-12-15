import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "blog-kzhrk-com",
		compatibilityDate: "2026-11-23",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "@tanstack/react-start/server-entry",
	},
});
