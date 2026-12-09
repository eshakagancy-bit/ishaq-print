"use client";

import { useEffect, useState, type ReactNode } from "react";
import { blogArticleHref, blogListingHref, blogSuggestionQuery, type BlogSuggestion } from "../lib/blog-public-query";
import { trackBlog } from "../lib/blog-analytics";
import BlogLink from "./blog/blog-link";

export const STOREFRONT_PRODUCT_RESULT_LIMIT = 12;

function EmptyResults() {
  return <div className="search-drawer-state no-results" role="status"><h3>لا توجد نتائج مطابقة</h3><p>جرّب كلمة بحث أخرى أو اختر فئة مختلفة.</p></div>;
}

function ArticleResults({ query, showEmpty }: { query: string; showEmpty: boolean }) {
  const [results, setResults] = useState<BlogSuggestion[] | "error" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        trackBlog("blog_search", { location: "storefront" });
        const params = new URLSearchParams({ q: query });
        const response = await fetch(`/api/blog/search?${params}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Blog search unavailable");
        const data = await response.json() as BlogSuggestion[];
        if (!controller.signal.aborted) setResults(data);
      } catch {
        if (!controller.signal.aborted) setResults("error");
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  if (results === null) return <p className="search-article-status" role="status">جارٍ البحث في المقالات…</p>;
  if (results === "error") return <p className="search-article-status" role="status">تعذّر البحث في المقالات.</p>;
  if (!results.length) return showEmpty ? <EmptyResults /> : null;
  return <section className="search-article-group" aria-labelledby="search-article-heading">
    <h3 id="search-article-heading">المقالات</h3>
    <ul>{results.map((article) => <li key={article.slug}><BlogLink href={blogArticleHref(article.slug)}>
      <strong dir="auto">{article.title}</strong>{article.summary && <span dir="auto">{article.summary}</span>}
    </BlogLink></li>)}</ul>
    <BlogLink href={blogListingHref({ q: query })} className="search-article-more">كل نتائج المقالات</BlogLink>
  </section>;
}

export default function StorefrontSearchResults({ open, query, productCount, productStatus, children }: {
  open: boolean; query: string; productCount: number; productStatus?: ReactNode; children: ReactNode;
}) {
  const articleQuery = open ? blogSuggestionQuery(query) : null;
  return <div className="search-drawer-results" aria-live="polite">
    {productStatus || (productCount > 0 && <section aria-labelledby="search-product-heading">
      <h3 id="search-product-heading" className="search-group-title">المنتجات</h3>
      <p className="search-result-count">{productCount > STOREFRONT_PRODUCT_RESULT_LIMIT
        ? `عرض ${STOREFRONT_PRODUCT_RESULT_LIMIT} من ${productCount}` : `${productCount} ${productCount === 1 ? "نتيجة" : "نتائج"}`}</p>
      <div className="search-results-list">{children}</div>
    </section>)}
    {!query.trim() && !productStatus && <div className="search-drawer-state"><p>ابدأ بالبحث عن منتج أو مقال</p></div>}
    {articleQuery ? <ArticleResults key={articleQuery} query={articleQuery} showEmpty={!productCount && !productStatus} />
      : open && query.trim() && !productCount && !productStatus ? <EmptyResults /> : null}
  </div>;
}
