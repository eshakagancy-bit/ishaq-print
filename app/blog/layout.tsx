import type { ReactNode } from "react";
import Link from "next/link";
import PublicTopBar from "../public-topbar";
import StorefrontFooter from "../storefront-footer";
import Image from "../storefront-image";
import PublicSearchControl from "../global-search-drawer";
import { CartDrawerOverlay, CartHeaderButton } from "../order-cart-ui";
import { BlogNavigationStatus } from "./navigation-status";
import { readBlogSiteSettings } from "./site-settings";
import { BlogAnalyticsPreference } from "./analytics";
import BlogLink from "./blog-link";

export default async function BlogLayout({ children }: { children: ReactNode }) {
  const settings = await readBlogSiteSettings();
  return <>
    <PublicTopBar settings={settings} />
    <header className="categories-index-header blog-store-header">
      <div className="container">
        <Link className="collection-brand" href="/">
          <Image src={settings.logoImage || "/brand/eshak-logo.png"} alt="وكالة إسحاق العالمية"
            width={160} height={70} sizes="160px" loading="eager" fetchPriority="low" />
        </Link>
        <nav aria-label="التنقل الرئيسي">
          <Link href="/">الرئيسية</Link><Link href="/printers">الطابعات</Link><Link href="/inks">الأحبار</Link><Link href="/papers">الأوراق</Link><BlogLink href="/blog" aria-current="location">المدونة</BlogLink>
        </nav>
        <div className="collection-header-actions">
          <CartHeaderButton compact /><PublicSearchControl /><Link className="categories-contact" href="/#contact">استشارات ومبيعات</Link>
        </div>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="public-blog">
      <BlogNavigationStatus />
      {children}
      <div className="container"><BlogAnalyticsPreference /></div>
    </main>
    <CartDrawerOverlay />
    <StorefrontFooter settings={settings} blogActive />
  </>;
}
