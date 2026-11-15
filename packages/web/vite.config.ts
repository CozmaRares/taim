import { defineConfig, loadEnv } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => ({
    define: {
        "import.meta.env.KEEP_TEST_IDS":
            JSON.stringify(
                loadEnv(mode, process.cwd(), "KEEP_TEST_IDS").KEEP_TEST_IDS,
            ) ?? "undefined",
    },
    plugins: [tanstackRouter({ target: "react" }), react(), tailwindcss()],
    resolve: {
        alias: {
            "@web": fileURLToPath(new URL("./src", import.meta.url)),
            "@server": fileURLToPath(new URL("../server/src", import.meta.url)),
            "@test": fileURLToPath(new URL("../test/src", import.meta.url)),
        },
    },
    build: {
        outDir: fileURLToPath(new URL("../../dist/public", import.meta.url)),
        emptyOutDir: true,
    },
    server: {
        port: 5173,
        strictPort: true,
        proxy: { "/api": "http://localhost:3000" },
    },
}));
