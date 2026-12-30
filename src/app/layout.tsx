import type { Metadata } from "next";
import { IBM_Plex_Mono, Outfit } from "next/font/google";
import { AppFrame } from "@/components/frame";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin", "latin-ext"], variable: "--font-outfit" });
const ibm = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm",
});

export const metadata: Metadata = {
  title: "Sportforma",
  description: "Garmin Connect egészségi és edzésdashboard",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu" className={`${outfit.variable} ${ibm.variable}`}>
      <body className="font-sans antialiased">
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
