import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sure — Score-to-Savings Engine",
  description:
    "Diagnostic credit score improvement & home loan spread unlock engine built for Sure.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        {children}
      </body>
    </html>
  );
}
