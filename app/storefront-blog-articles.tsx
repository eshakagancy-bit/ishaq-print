import { Suspense } from "react";
import { readStorefrontBlogCards } from "../lib/blog-public";
import type { PublicEnabledCategory } from "./public-categories";
import BlogCard from "./blog/blog-card";
import BlogLink from "./blog/blog-link";

type Props = { target?: number | PublicEnabledCategory; fallbackCategory?: PublicEnabledCategory };

async function Articles({ target, fallbackCategory }: Props) {
  const matched = await readStorefrontBlogCards(target);
  const usingFallback = matched.length === 0 && fallbackCategory !== undefined;
  const articles = usingFallback ? await readStorefrontBlogCards(fallbackCategory) : matched;
  if (!articles.length) return null;
  const heading = target === undefined ? "أحدث مقالات المدوّنة"
    : typeof target === "number" && !usingFallback ? "مقالات عن هذا المنتج" : "مقالات عن هذه الفئة";

  return <section className="container storefront-blog-section" aria-labelledby="storefront-blog-heading">
    <div className="blog-results-heading">
      <h2 id="storefront-blog-heading">{heading}</h2>
      {target === undefined && <BlogLink href="/blog">عرض جميع المقالات</BlogLink>}
    </div>
    <div className="blog-grid">{articles.map((article) => <BlogCard key={article.slug} article={article} />)}</div>
  </section>;
}

export default function StorefrontBlogArticles(props: Props) {
  return <Suspense fallback={null}><Articles {...props} /></Suspense>;
}
