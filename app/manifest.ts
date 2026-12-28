import { appName } from "@/lib/config";

export default function manifest() {
  return {
    name: appName,
    short_name: appName,
    display: "standalone",
    start_url: "/",
    background_color: "#faf8f3",
    theme_color: "#faf8f3",
    icons: [192, 512].map((n) => ({
      src: "/icon" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
    })),
  };
}
