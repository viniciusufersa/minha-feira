import "@fontsource-variable/newsreader";
import "./style.css";
import { appName } from "@/lib/config";

export const metadata = {
  title: appName,
  icons: { apple: "/icon180.png", icon: "/icon192.png" },
};

export const viewport = { viewportFit: "cover", themeColor: "#faf8f3" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
