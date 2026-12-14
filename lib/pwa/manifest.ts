import type { MetadataRoute } from "next";

/** What phones need to install SignOff from the website as its own app (home screen icon, full screen). */
export function signoffManifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SignOff",
    short_name: "SignOff",
    description: "Proofing, approval and ordering for sign shops.",
    start_url: "/jobs",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#fafaf7",
    theme_color: "#c2410c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
