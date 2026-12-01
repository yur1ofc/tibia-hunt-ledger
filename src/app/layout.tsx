import type { Metadata } from "next";
import { FirebaseAuthProvider } from "@/components/firebase-auth-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Hunt Ledger — diário e análise de hunts do Tibia",
    template: "%s · Hunt Ledger",
  },
  description:
    "Registre sessões de caça, importe analyzers, compare resultados e descubra as melhores hunts com dados da comunidade. Feito para Tibia.",
  applicationName: "Hunt Ledger",
  keywords: ["Tibia", "hunt analyzer", "XP/h", "loot", "Tibia hunts", "diário de caça"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#08090c" />
      </head>
      <body className="font-sans antialiased">
        <FirebaseAuthProvider>{children}</FirebaseAuthProvider>
      </body>
    </html>
  );
}
