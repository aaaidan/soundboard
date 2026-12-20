import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            manifestFilename: "manifest.json",
            includeAssets: ["apple-touch-icon.png"],
            workbox: { globPatterns: ["**/*.{js,css,html,png,wav}"] },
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
