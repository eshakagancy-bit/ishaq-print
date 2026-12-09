import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blogListingHref, BLOG_MAX_PAGE, BLOG_PUBLIC_PAGE_SIZE, parseBlogFilters, readBlogListing, type BlogFilters, type BlogSearchParams } from "../../lib/blog-public";
import { SITE_NAME } from "../seo";
import BlogCard from "./blog-card";
import BlogBreadcrumb from "./breadcrumb";
import BlogLink from "./blog-link";
import { publicBlogMetadata, unavailableBlogMetadata } from "./metadata";

const description = "أدلة عملية ومقالات تساعدك على اختيار الطابعات والأحبار والأوراق واستخدامها بكفاءة.";

type Props = { searchParams: Promise<BlogSearchParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseBlogFilters(await searchParams);
  if (!filters) return unavailableBlogMetadata;
  const result = await readBlogListing(filters.q, filters.category, filters.page);
  if (!result) return unavailableBlogMetadata;
  const heading = filters.q ? "نتائج البحث في المدوّنة" : result.selected_category || "المدوّنة";
  const number = filters.page > 1 ? `، الصفحة ${filters.page}` : "";
  const metadata = publicBlogMetadata({ title: `${heading}${number} | ${SITE_NAME}`, description, path: blogListingHref(filters) });
  if (filters.q || filters.category) metadata.robots = { index: false, follow: true };
  return metadata;
}

function Pagination({ filters, total }: { filters: BlogFilters; total: number }) {
  const last = Math.min(BLOG_MAX_PAGE, Math.ceil(total / BLOG_PUBLIC_PAGE_SIZE));
  if (last <= 1) return null;
  const pages = [...new Set([1, filters.page - 1, filters.page, filters.page + 1, last])]
    .filter((page) => page >= 1 && page <= last).sort((a, b) => a - b);
  const href = (page: number) => blogListingHref({ ...filters, page });
  return <nav className="blog-pages" aria-label="صفحات المقالات">
    {filters.page > 1 && <BlogLink href={href(filters.page - 1)} rel="prev">السابق</BlogLink>}
    {pages.map((page, index) => <span key={page}>
      {index > 0 && page > pages[index - 1] + 1 && <span className="blog-pages-gap" aria-hidden="true">…</span>}
      {page === filters.page ? <span aria-current="page" aria-label={`الصفحة ${page}`}>{page}</span>
        : <BlogLink href={href(page)} aria-label={`الصفحة ${page}`}>{page}</BlogLink>}
    </span>)}
    {filters.page < last && <BlogLink href={href(filters.page + 1)} rel="next">التالي</BlogLink>}
  </nav>;
}

export default async function BlogPage({ searchParams }: Props) {
  const filters = parseBlogFilters(await searchParams);
  if (!filters) notFound();
  const result = await readBlogListing(filters.q, filters.category, filters.page);
  if (!result) notFound();
  const { eligible_count, selected_category, categories, featured, articles, total } = result;
  return <div className="container blog-listing">
    <BlogBreadcrumb />
    <header className="blog-intro"><h1>مدوّنة وكالة إسحاق</h1><p>{description}</p></header>
    <form className="blog-search" action="/blog" method="get" role="search" aria-label="البحث في المدوّنة" data-blog-navigation>
      <label htmlFor="blog-query">ابحث في المقالات</label>
      <div>
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        <input id="blog-query" type="search" name="q" dir="auto" maxLength={100} defaultValue={filters.q}
          placeholder="ابحث عن موضوع أو موديل طابعة" />
        <button className="blog-button blog-button-primary" type="submit">بحث</button>
      </div>
    </form>
    {categories.length > 0 && <nav className="blog-filters" aria-label="فئات المقالات">
      <BlogLink href={blogListingHref({ q: filters.q })} aria-current={!filters.category ? "true" : undefined}>الكل <span>{eligible_count}</span></BlogLink>
      {categories.map(({ slug, name, count }) => <BlogLink key={slug} href={blogListingHref({ q: filters.q, category: slug })}
        aria-current={filters.category === slug ? "true" : undefined}><bdi>{name}</bdi> <span>{count}</span></BlogLink>)}
      {selected_category && !categories.some(({ slug }) => slug === filters.category)
        && <span className="blog-filter-current" aria-current="true"><bdi>{selected_category}</bdi> <span>0</span></span>}
    </nav>}
    {featured && <BlogCard article={featured} featured />}
    {articles.length ? <section className="blog-results" aria-labelledby="blog-results-title">
      <div className="blog-results-heading"><h2 id="blog-results-title">{filters.q ? "نتائج البحث" : selected_category || "أحدث المقالات"}</h2>
        {filters.q && <BlogLink href={blogListingHref({ category: filters.category })}>مسح البحث</BlogLink>}</div>
      <div className="blog-grid">{articles.map((article, index) => <BlogCard key={article.slug} article={article} priority={!featured && index === 0} />)}</div>
    </section> : !featured && <section className="blog-message">
      <h2>{filters.q ? "لم نجد مقالات تطابق بحثك" : "لا توجد مقالات منشورة هنا بعد"}</h2>
      {(filters.q || filters.category) && <p><BlogLink href="/blog">عرض جميع المقالات</BlogLink></p>}
    </section>}
    <Pagination filters={filters} total={total} />
  </div>;
}
