import "server-only";
import { cache } from "react";
import categories from "../content/blog/categories.json";
import entries from "../content/blog/articles.json";
import { normalizeProductSearchText } from "../app/global-product-search";
import type { PublicEnabledCategory } from "../app/public-categories";
import type { BlogDocumentImage } from "../app/blog-document";
import { blogMediaIds, contentRecord, parseBlogImport, type BlogNode } from "./blog-content";
import { normalizeBlogQuery, type BlogFilters, type BlogSuggestion } from "./blog-public-query";

export { blogArticleHref, blogListingHref, type BlogFilters } from "./blog-public-query";

export const BLOG_PUBLIC_PAGE_SIZE = 9;
export const BLOG_MAX_PAGE = 100;
export type BlogSearchParams = Record<string, string | string[] | undefined>;

const categorySlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const articleSlug = /^[a-z0-9\u0621-\u064a]+(?:-[a-z0-9\u0621-\u064a]+)*$/;
const catalogCategories = new Set(["printers", "papers", "inks", "laser_inks"]);
const imagePath = /^\/(?:blog-images|products|brand|categories|hero)\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:avif|gif|jpe?g|png|webp)$/i;

export function parseBlogFilters(params: BlogSearchParams): BlogFilters | null {
  if (Array.isArray(params.q) || Array.isArray(params.category) || Array.isArray(params.page)) return null;
  const q = normalizeBlogQuery(params.q ?? "");
  const category = params.category ?? "";
  const page = params.page ?? "1";
  if (q === null
    || category && (category.length > 100 || !categorySlug.test(category))
    || !/^(?:[1-9]\d?|100)$/.test(page)) return null;
  return { q, category, page: Number(page) };
}

export type PublicBlogCard = {
  slug: string; title: string; summary: string; author_name: string; category_slug: string;
  category_name: string; category_active: boolean; reading_minutes: number;
  first_published_at: string; modified_at: string; cover: BlogDocumentImage | undefined;
};

function field(value: unknown, max: number, label: string) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`Invalid blog ${label}`);
  return value.trim();
}

function date(value: unknown, label: string) {
  const raw = field(value, 30, label);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(raw)
    || !Number.isFinite(Date.parse(raw)) || new Date(raw).toISOString().replace(".000Z", "Z") !== raw.replace(".000Z", "Z")) {
    throw new Error(`Invalid blog ${label}`);
  }
  return new Date(raw).toISOString();
}

function plainText(node: BlogNode): string {
  return node.text ?? (node.content ?? []).map(plainText).join(" ");
}

function readImage(value: unknown): [string, BlogDocumentImage] {
  const entry = contentRecord(value, ["assetId", "path", "alt", "width", "height"], "image");
  const assetId = field(entry.assetId, 36, "image ID");
  const url = field(entry.path, 240, "image path");
  const alt = field(entry.alt, 180, "image alt text");
  const { width, height } = entry;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(assetId) || !imagePath.test(url)
    || typeof width !== "number" || !Number.isSafeInteger(width) || width < 1 || width > 12000
    || typeof height !== "number" || !Number.isSafeInteger(height) || height < 1 || height > 12000) {
    throw new Error("Invalid blog image");
  }
  return [assetId.toLowerCase(), { url, alt, width, height, isStatic: true, variants: "" }];
}

const categoryMap = new Map<string, { slug: string; name: string; active: boolean; catalogCategory: string | null }>();
for (const value of categories) {
  const item = contentRecord(value, ["slug", "name", "active", "catalogCategory"], "category");
  const slug = field(item.slug, 100, "category slug");
  if (!categorySlug.test(slug) || categoryMap.has(slug) || typeof item.active !== "boolean"
    || item.catalogCategory !== null && (typeof item.catalogCategory !== "string" || !catalogCategories.has(item.catalogCategory))) {
    throw new Error(`Invalid blog category: ${slug}`);
  }
  categoryMap.set(slug, { slug, name: field(item.name, 100, "category name"), active: item.active, catalogCategory: item.catalogCategory });
}

type Article = {
  article: PublicBlogCard; body: ReturnType<typeof parseBlogImport>["body"];
  images: Map<string, BlogDocumentImage>; productIds: number[];
  featured: boolean; titleSearch: string; searchText: string;
};

const published = new Map<string, Article>();
const slugs = new Set<string>();
const sources = new Set<string>();
for (const value of entries as unknown[]) {
  const row = contentRecord(value, ["slug", "status", "publishedAt", "modifiedAt", "featured", "images", "article"], "article");
  const slug = field(row.slug, 100, "article slug");
  const { sourceId, categorySlug: category, title, author, excerpt, body, productIds: ids, coverId, coverAlt } = parseBlogImport(row.article);
  const categoryEntry = categoryMap.get(category);
  if (!articleSlug.test(slug) || slugs.has(slug) || sources.has(sourceId) || !categoryEntry
    || row.status !== "draft" && row.status !== "published"
    || row.featured !== undefined && typeof row.featured !== "boolean") {
    throw new Error(`Invalid or duplicate blog article: ${slug}`);
  }
  slugs.add(slug);
  sources.add(sourceId);
  if (row.status === "draft") continue;

  const publishedAt = date(row.publishedAt, "publication date");
  const modifiedAt = row.modifiedAt === undefined ? publishedAt : date(row.modifiedAt, "modification date");
  if (Date.parse(publishedAt) > Date.now() || modifiedAt < publishedAt) throw new Error(`Invalid blog dates: ${slug}`);

  const productIds = ids.map(Number);
  if (productIds.some(id => !Number.isSafeInteger(id))) throw new Error(`Invalid catalog ID: ${slug}`);
  if (row.images !== undefined && !Array.isArray(row.images)) throw new Error(`Invalid images: ${slug}`);
  const sourcesForImages = (row.images ?? []).map(readImage);
  const images = new Map(sourcesForImages);
  const cover = coverId ? images.get(coverId) : undefined;
  if (images.size !== sourcesForImages.length || coverId && !cover || blogMediaIds(body.doc).some(id => !images.has(id))) {
    throw new Error(`Missing or duplicate blog image: ${slug}`);
  }

  const text = plainText(body.doc).trim();
  published.set(slug, {
    article: {
      slug, title, summary: excerpt, author_name: author, category_slug: category,
      category_name: categoryEntry.name, category_active: categoryEntry.active,
      reading_minutes: Math.max(1, Math.ceil(text.split(/\s+/u).length / 200)),
      first_published_at: publishedAt, modified_at: modifiedAt,
      cover: cover && { ...cover, alt: coverAlt || cover.alt },
    },
    body, images, productIds, featured: row.featured === true,
    titleSearch: normalizeProductSearchText(title),
    searchText: normalizeProductSearchText(`${title} ${excerpt} ${categoryEntry.name} ${text}`),
  });
}

const recent = [...published.values()].sort((a, b) =>
  b.article.first_published_at.localeCompare(a.article.first_published_at) || a.article.slug.localeCompare(b.article.slug));

function matchingArticles(q: string) {
  if (!q) return recent;
  const tokens = normalizeProductSearchText(q).split(" ").filter(Boolean);
  if (!tokens.length) return [];
  const score = (item: Article) => tokens.filter(token => item.titleSearch.includes(token)).length;
  return recent.filter(item => tokens.every(token => item.searchText.includes(token)))
    .sort((a, b) => score(b) - score(a));
}

export const readStorefrontBlogCards = cache((target?: number | PublicEnabledCategory): PublicBlogCard[] =>
  recent.filter(item => {
    if (typeof target === "number") return item.productIds.includes(target);
    if (typeof target === "string") {
      const category = categoryMap.get(item.article.category_slug);
      return category?.active && category.catalogCategory === target;
    }
    return true;
  }).slice(0, 3).map(item => item.article));

export function searchBlogSuggestions(q: string, signal: AbortSignal): BlogSuggestion[] {
  signal.throwIfAborted();
  return matchingArticles(q).slice(0, 6).map(({ article: { slug, title, summary } }) => ({ slug, title, summary }));
}

export function readBlogSitemap() {
  return recent.map(({ article: { slug, modified_at } }) => ({ slug, modified_at }));
}

export const readBlogListing = cache((q: string, category: string, page: number) => {
  const selected = category ? categoryMap.get(category) : undefined;
  if (category && !selected?.active || !Number.isInteger(page) || page < 1 || page > BLOG_MAX_PAGE) return null;
  const eligible = matchingArticles(q);
  const counts = new Map<string, number>();
  for (const { article } of eligible) counts.set(article.category_slug, (counts.get(article.category_slug) ?? 0) + 1);
  const facets = [...categoryMap.values()].flatMap(({ slug, name, active }) => {
    const count = counts.get(slug);
    return active && count ? [{ slug, name, count }] : [];
  });

  // Keep the promoted article out of ordinary pagination, including on later pages.
  const featured = !q && !category ? eligible.find(item => item.featured) : undefined;
  const ordinary = eligible.filter(item => item !== featured && (!category || item.article.category_slug === category));
  const offset = (page - 1) * BLOG_PUBLIC_PAGE_SIZE;
  if (page > 1 && offset >= ordinary.length) return null;
  return {
    total: ordinary.length, eligible_count: eligible.length, categories: facets,
    selected_category: selected?.name ?? null, featured: page === 1 ? featured?.article ?? null : null,
    articles: ordinary.slice(offset, offset + BLOG_PUBLIC_PAGE_SIZE).map(item => item.article),
  };
});

export const readBlogArticle = cache((segment: string) => {
  let slug: string;
  try { slug = decodeURIComponent(segment); } catch { return null; }
  const result = published.get(slug);
  if (!result) return null;
  const ids = new Set(result.productIds);
  const category = result.article.category_slug;
  const related = recent.filter(item => item !== result).map(item => ({
    article: item.article,
    sharedProducts: item.productIds.filter(id => ids.has(id)).length,
    sameCategory: item.article.category_slug === category,
  })).sort((a, b) => b.sharedProducts - a.sharedProducts || Number(b.sameCategory) - Number(a.sameCategory))
    .slice(0, 3).map(item => item.article);
  return { article: result.article, body: result.body, images: result.images, productIds: result.productIds, related };
});
