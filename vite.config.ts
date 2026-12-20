import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    server: { allowedHosts: [".local"] },
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            manifestFilename: "manifest.json",
            includeAssets: ["apple-touch-icon.png"],
            workbox: { globPatterns: ["**/*.{js,css,html,png,m4a}"] },
            manifest: {
                name: "Soundboard",
                short_name: "Soundboard",
                display: "standalone",
                orientation: "portrait",
                background_color: "#111111",
                theme_color: "#111111",
                icons: [
                    {
                        src: "icon-192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                    {
                        src: "icon-512.png",
                        sizes: "512x512",
                        type: "image/png",
                    },
                ],
            },
        }),
    ],
});
