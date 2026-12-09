import Link from "next/link";
import type { ReactNode } from "react";
import BlogLink from "./blog-link";

export default function BlogBreadcrumb({ children }: { children?: ReactNode }) {
  return <nav className="blog-breadcrumb" aria-label="مسار الصفحة">
    <ol><li><Link href="/">الرئيسية</Link></li>
      <li>{children ? <BlogLink href="/blog">المدوّنة</BlogLink> : <span aria-current="page">المدوّنة</span>}</li>
      {children && <li><span aria-current="page"><bdi>{children}</bdi></span></li>}
    </ol>
  </nav>;
}
