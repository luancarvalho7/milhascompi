import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lumar Advisory",
  description: "Jornada visual mobile da Lumar Advisory.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
