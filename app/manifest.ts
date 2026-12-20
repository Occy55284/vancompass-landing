import type { MetadataRoute } from "next";

// Lets people "Add to Home Screen" so Holiday Planner opens full-screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Holiday Planner",
    short_name: "Holidays",
    description: "Staff holiday requests and approvals",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#12304a",
    theme_color: "#12304a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
