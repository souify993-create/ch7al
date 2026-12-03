import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CH7AL — شحال", short_name: "CH7AL", description: "Les prix du quotidien au Maroc",
    start_url: "/", display: "standalone", background_color: "#061514", theme_color: "#0b2824",
    lang: "fr", icons: []
  };
}