import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lotteries RAG",
  description: "A simple lottery application with RAG",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
