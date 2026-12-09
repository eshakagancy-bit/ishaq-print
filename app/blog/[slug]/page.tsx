import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogArticleHref, blogListingHref, readBlogArticle, readBlogSitemap } from "../../../lib/blog-public";
import { getPublicProductsByIds } from "../../../lib/site-database";
import BlogDocument, { blogHeadingEntries } from "../../blog-document";
import { yemenTelHref, yemenWhatsappHref } from "../../contact-links";
import { getProductDetailsHref } from "../../product-details-href";
import { SITE_NAME } from "../../seo";
import { defaultSiteSettings } from "../../site-defaults";
import Image from "../../storefront-image";
import BlogCard, { BlogCoverImage, BlogDate, ReadingTime } from "../blog-card";
import BlogBreadcrumb from "../breadcrumb";
import BlogLink from "../blog-link";
import { readBlogSiteSettings } from "../site-settings";
import { BlogArticleAnalytics } from "../analytics";
import { BlogCopyLink, BlogReadingProgress } from "./reader-tools";
import { publicBlogMetadata, unavailableBlogMetadata } from "../metadata";
import { absoluteSiteUrl, buildBlogPostingStructuredData, buildBreadcrumbStructuredData, jsonLdScriptProps } from "../../structured-data";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const revalidate = 300;

export function generateStaticParams() {
  return readBlogSitemap().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await readBlogArticle((await params).slug);
  if (!result) return unavailableBlogMetadata;
  const { article } = result;
  const image = article.cover && absoluteSiteUrl(article.cover.url);
  const meta = publicBlogMetadata({ title: `${article.title} | ${SITE_NAME}`, description: article.summary, path: blogArticleHref(article.slug), image });
  return {
    ...meta, authors: [{ name: article.author_name }],
    openGraph: {
      ...meta.openGraph, type: "article", authors: [article.author_name],
      publishedTime: article.first_published_at, modifiedTime: article.modified_at, section: article.category_name,
      ...(article.cover && image && { images: [{ url: image, alt: article.cover.alt || article.title, width: article.cover.width, height: article.cover.height }] }),
    },
    ...(image && { twitter: { ...meta.twitter, images: [{ url: image, alt: article.cover?.alt || article.title }] } }),
  };
}

export default async function BlogArticle({ params }: Props) {
  const result = await readBlogArticle((await params).slug);
  if (!result) notFound();

  const { article, body, images, productIds, related } = result;
  const [settings, products] = await Promise.all([readBlogSiteSettings(), getPublicProductsByIds(productIds).catch(() => [])]);
  const headings = blogHeadingEntries(body);
  const path = blogArticleHref(article.slug);
  const url = absoluteSiteUrl(path);
  const structuredData = [buildBlogPostingStructuredData({ title: article.title, description: article.summary, path,
    image: article.cover?.url, author: article.author_name, published: article.first_published_at, modified: article.modified_at }),
  buildBreadcrumbStructuredData([{ name: "الرئيسية", path: "/" }, { name: "المدوّنة", path: "/blog" }, { name: article.title, path }])];
  const share = encodeURIComponent(`${article.title}\n${url}`);
  const phone = yemenTelHref(settings.salesPhone, defaultSiteSettings.salesPhone);
  const whatsapp = yemenWhatsappHref(settings.generalWhatsapp, `مرحبًا، أود استشارة فريق المبيعات بخصوص «${article.title}».\n${url}`, defaultSiteSettings.generalWhatsapp);

  return <div className="container blog-article-page">
    <script {...jsonLdScriptProps(structuredData)} />
    <BlogBreadcrumb>{article.title}</BlogBreadcrumb>
    <BlogReadingProgress /><BlogArticleAnalytics slug={article.slug} />
    <article id="blog-reading">
      <header className="blog-article-header blog-reading-width">
        <p className="blog-category">{article.category_active
          ? <BlogLink href={blogListingHref({ category: article.category_slug })}><bdi>{article.category_name}</bdi></BlogLink>
          : <bdi>{article.category_name}</bdi>}</p>
        <h1 dir="auto">{article.title}</h1>
        {article.summary && <p className="blog-article-summary" dir="auto">{article.summary}</p>}
        <div className="blog-meta">
          <span>بقلم <bdi>{article.author_name}</bdi></span>
          <span>نُشر في <BlogDate date={article.first_published_at} /></span>
          <span>آخر تحديث <BlogDate date={article.modified_at} /></span>
          <ReadingTime minutes={article.reading_minutes} />
        </div>
      </header>
      <div className="blog-article-cover"><BlogCoverImage cover={article.cover} priority sizes="(max-width: 960px) 94vw, 920px" /></div>
      <div className="blog-reading-width">
        {headings.size > 0 && <nav className="blog-toc" aria-labelledby="blog-toc-title">
          <h2 id="blog-toc-title">محتويات المقال</h2>
          <ul>{Array.from(headings.values(), ({ id, label, level }) => <li key={id} className={`blog-toc-h${level}`}>
            <a href={`#${encodeURIComponent(id)}`}><bdi>{label}</bdi></a>
          </li>)}</ul>
        </nav>}
        <BlogDocument body={body} images={images} headings={headings} />
      </div>
    </article>
    <div className="blog-reading-width blog-article-actions">
      <section className="blog-share" aria-labelledby="blog-share-title">
        <h2 id="blog-share-title">شارك المقال</h2>
        <div>
          <a className="blog-button" data-blog-click="share-whatsapp" href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener noreferrer">واتساب</a>
          <a className="blog-button" data-blog-click="share-facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">فيسبوك</a>
          <BlogCopyLink url={url} slug={article.slug} />
        </div>
      </section>
      <section className="blog-sales" aria-labelledby="blog-sales-title">
        <div><h2 id="blog-sales-title">تواصل مع فريق المبيعات</h2><p>نساعدك في اختيار المنتج المناسب لاحتياجاتك.</p></div>
        <div><a className="blog-button blog-button-primary" href={whatsapp} data-blog-click="whatsapp" target="_blank" rel="noopener noreferrer">راسلنا عبر واتساب</a>
          <a className="blog-button" href={phone} data-blog-click="sales">اتصل بالمبيعات</a></div>
      </section>
    </div>
    {products.length > 0 && <section className="blog-related" aria-labelledby="related-products-title">
      <h2 id="related-products-title">منتجات مرتبطة بالمقال</h2>
      <div className="similar-printers blog-product-grid">{products.slice(0, 4).map((product) => <Link data-blog-click="product" data-product={product.id} href={getProductDetailsHref(product)} key={product.id}>
        <Image src={product.image || "/brand/eshak-logo.png"} alt="" width={320} height={230} sizes="(max-width: 620px) 43vw, 260px" />
        <b><bdi>{product.name}</bdi></b>
      </Link>)}</div>
    </section>}
    {related.length > 0 && <section className="blog-related" aria-labelledby="related-articles-title">
      <h2 id="related-articles-title">مقالات ذات صلة</h2>
      <div className="blog-grid">{related.map((item) => <BlogCard key={item.slug} article={item} related />)}</div>
    </section>}
  </div>;
}
