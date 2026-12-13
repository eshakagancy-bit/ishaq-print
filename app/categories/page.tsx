import type { Metadata } from "next";
import Image from "../storefront-image";
import Link from "next/link";
import { getProductSummaries, getSiteSettings } from "../../lib/site-database";
import { publicMetadata } from "../seo";
import StorefrontFooter from "../storefront-footer";
import PublicSearchControl from "../global-search-drawer";
import BlogLink from "../blog/blog-link";
import { CartDrawerOverlay, CartHeaderButton } from "../order-cart-ui";
import PublicTopBar from "../public-topbar";
import StorefrontCategoryLinks from "../storefront-category-links";
import { buildBreadcrumbStructuredData, jsonLdScriptProps } from "../structured-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata({
  title: "مستلزمات الطباعة في اليمن | وكالة إسحاق العالمية",
  description: "تصفح أقسام الطابعات والأحبار وأحبار الليزر وأوراق الطباعة لدى وكالة إسحاق العالمية في صنعاء، مع التوصيل إلى محافظات اليمن.",
  path: "/categories",
});

export default async function CategoriesPage() {
  const [settings, products] = await Promise.all([getSiteSettings(), getProductSummaries("laser_inks")]);
  return <><main id="main-content" tabIndex={-1} className="categories-index-page" dir="rtl">
    <script {...jsonLdScriptProps(buildBreadcrumbStructuredData([{ name: "الرئيسية", path: "/" }, { name: "الفئات", path: "/categories" }]))} />
    <PublicTopBar settings={settings}/>
    <header className="categories-index-header"><div className="container"><Link className="collection-brand" href="/"><Image src={settings.logoImage || "/brand/eshak-logo.png"} alt="وكالة إسحاق العالمية" width={160} height={70} sizes="160px" loading="eager" fetchPriority="low" /></Link><nav aria-label="التنقل الرئيسي"><Link href="/">الرئيسية</Link><Link href="/printers">الطابعات</Link><Link href="/inks">الأحبار</Link><Link href="/papers">الأوراق</Link><BlogLink href="/blog">المدونة</BlogLink></nav><div className="collection-header-actions"><CartHeaderButton compact/><PublicSearchControl/><Link className="categories-contact" href="/#contact">استشارات ومبيعات</Link></div></div></header>
    <section className="container categories-index-content">
      <nav className="collection-breadcrumb" aria-label="مسار الصفحة"><Link href="/">الرئيسية</Link><span aria-hidden="true">/</span><b>الفئات</b></nav>
      <div className="categories-index-title"><h1>طابعات ومستلزمات الطباعة</h1><p>تصفح الطابعات والأحبار والأوراق بحسب حاجتك، واعثر على موديل طابعتك أو المستلزمات المتوافقة معها.</p></div>
      <StorefrontCategoryLinks products={products}/>
    </section>
    <CartDrawerOverlay/><StorefrontFooter settings={settings} /></main></>;
}
