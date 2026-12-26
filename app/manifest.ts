import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PictureMyRoom AI Interior Design",
    short_name: "PictureMyRoom",
    description: "Upload a room photo, see your room redesigned, and shop real furniture matched to the design inside your budget.",
    start_url: "/",
    display: "standalone",
    background_color: "#fffaf5",
    theme_color: "#3b2314",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
