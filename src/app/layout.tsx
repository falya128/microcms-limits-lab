import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "microCMS Limits Lab",
  description: "「microCMS で作れないもの」を探しに行って、限界を確かめる検証プロジェクト",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
