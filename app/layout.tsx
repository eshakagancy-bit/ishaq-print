import type { Metadata } from "next";
import "./globals.css";
import "./blog/blog.css";
import { publicMetadata, SITE_NAME, SITE_URL } from "./seo";
import { OrderCartProvider } from "./order-cart-provider";
import StorefrontBlogHistory from "./storefront-blog-history";

const title = `${SITE_NAME} | طابعات إبسون ومستلزمات الطباعة في صنعاء`;
const description = "توفّر وكالة إسحاق العالمية في شارع صخر بصنعاء حلول طباعة إبسون للأفراد والشركات، من الطابعات إلى الأحبار والأوراق، مع التوصيل إلى جميع محافظات اليمن.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...publicMetadata({ title, description, path: "/" }),
  authors: [{ name: "Engineer Ai / Adeeb Mohammed Ali" }],
  applicationName: SITE_NAME,
  verification: {
    google: "4oT6WsQIBgEQw0rofunLh8bRT5vR1BYz0RXOVBJhqi0",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth">
      <body><OrderCartProvider><a className="skip-link" href="#main-content">تجاوز إلى المحتوى</a>{children}<StorefrontBlogHistory /></OrderCartProvider></body>
    </html>
  );
}
