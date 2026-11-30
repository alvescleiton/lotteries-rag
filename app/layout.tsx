import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tira-dúvidas das Loterias",
  description: "Pergunte sobre as loterias e receba respostas com a fonte.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="scheme-light-dark">
      <body className={onest.className}>{children}</body>
    </html>
  );
}
