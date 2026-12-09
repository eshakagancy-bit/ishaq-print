export type BlogFilters = { q: string; category: string; page: number };

export function normalizeBlogQuery(value: string) {
  if (value.length > 400) return null;
  const query = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  return Array.from(query).length <= 100 && !/[\p{Cc}\p{Cf}]/u.test(query) ? query : null;
}

export function blogSuggestionQuery(value: string) {
  const query = normalizeBlogQuery(value);
  return query && Array.from(query).length >= 2 && /[\p{L}\p{N}]/u.test(query) ? query : null;
}

export function blogListingHref({ q = "", category = "", page = 1 }: Partial<BlogFilters> = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/blog?${params}` : "/blog";
}

export function blogArticleHref(slug: string) {
  return `/blog/${encodeURIComponent(slug)}`;
}

export type BlogSuggestion = { slug: string; title: string; summary: string };
