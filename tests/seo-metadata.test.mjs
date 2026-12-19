import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { productMetadata, publicMetadata, SITE_NAME, SITE_URL } from "../app/seo.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("public metadata contains canonical, Open Graph and Twitter values", () => {
  const metadata = publicMetadata({ title: "اختبار", description: "وصف فعلي", path: "/printers" });
  assert.equal(SITE_URL, "https://ishaq-print-zeta.vercel.app");
  assert.equal(metadata.alternates.canonical, "/printers");
  assert.equal(metadata.openGraph.url, "/printers");
  assert.equal(metadata.openGraph.title, "اختبار");
  assert.equal(metadata.twitter.card, "summary_large_image");
  assert.deepEqual(metadata.robots, { index: true, follow: true });
});

test("main and category metadata mention only published categories", () => {
  const sources = ["app/layout.tsx", "app/category-intro.tsx", "app/printers/page.tsx", "app/papers/page.tsx", "app/inks/page.tsx"]
    .map(read).join("\n");
  for (const published of ["طابعات", "الأوراق", "أحبار"]) assert.match(sources, new RegExp(published));
  for (const unpublished of ["لابتوبات", "شبكات", "كاميرات", "أجهزة إلكترونية"]) assert.doesNotMatch(sources, new RegExp(unpublished));
});

test("product metadata is dynamic and uses real product content", () => {
  for (const source of ["app/printers/[slug]/page.tsx", "app/papers/[slug]/page.tsx", "app/inks/[slug]/page.tsx"].map(read)) {
    assert.match(source, /generateMetadata/);
    assert.match(source, /product\.description/);
    assert.match(source, /productMetadata\(product,/);
  }
});

test("product SEO overrides independently and preserves paper fallback, social metadata and canonical", () => {
  const paper = { category: "papers", name: "ورق", paperSpecifications: { nameEn: " Photo Paper " }, description: "" };
  const path = "/papers/42-photo-paper";
  const fallback = productMetadata(paper, path);
  assert.equal(fallback.title, `Photo Paper | ${SITE_NAME}`);
  assert.equal(fallback.description, "تفاصيل ومواصفات Photo Paper");
  assert.deepEqual(productMetadata({ ...paper, seoTitle: " \t", seoDescription: null }, path), fallback);
  const custom = productMetadata({ ...paper, seoTitle: `عنوان | ${SITE_NAME} | ${SITE_NAME}`, seoDescription: " وصف مستقل " }, path);
  assert.equal(custom.title, `عنوان | ${SITE_NAME}`);
  assert.equal(custom.description, "وصف مستقل");
  assert.deepEqual(custom.alternates, fallback.alternates);
  for (const social of [custom.openGraph, custom.twitter]) {
    assert.equal(social.title, custom.title);
    assert.equal(social.description, custom.description);
  }
});

test("sitemap contains public lists and products but never admin", () => {
  const sitemap = read("app/sitemap.ts");
  for (const path of ["/categories", "/printers", "/papers", "/inks", "/laser-inks", "/maintenance"]) assert.match(sitemap, new RegExp(path));
  assert.match(sitemap, /getPrinterSlug/);
  assert.match(sitemap, /getPaperSlug/);
  assert.match(sitemap, /getInkSlug/);
  assert.doesNotMatch(sitemap, /["'`]\/admin/);
});

test("robots blocks admin and no commercial schema is invented", () => {
  const robots = read("app/robots.ts");
  assert.match(robots, /disallow: \["\/admin"/);
  for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot", "GPTBot"]) {
    assert.match(robots, new RegExp(`userAgent: "${bot}"`));
  }
  const application = ["app/layout.tsx", "app/page.tsx", "app/seo.ts"].map(read).join("\n");
  assert.doesNotMatch(application, /AggregateRating|offers|priceCurrency|availability/);
});

test("sitemap uses real product update timestamps when available", () => {
  assert.match(read("app/sitemap.ts"), /product\.updatedAt/);
  const database = read("lib/site-database.ts");
  assert.match(database, /export async function getSitemapProducts/);
  assert.match(database, /updatedAt: row\.updated_at/);
});

test("tested public page shells expose one intentional h1 per rendered route", () => {
  const home = read("app/home-client.tsx");
  const lists = read("app/category-intro.tsx");
  const categories = read("app/categories/page.tsx");
  assert.equal((home.match(/<h1\b/g) || []).length, 2);
  assert.match(home, /className="container home-intro">\s*<h1>/);
  assert.match(home, /pageView === "maintenance"[\s\S]*?<h1 id="maintenance-page-title"/);
  assert.equal((lists.match(/<h1\b/g) || []).length, 1);
  assert.equal((categories.match(/<h1\b/g) || []).length, 1);
});


test("blank SEO preserves the exact legacy title in every product category", () => {
  for (const category of ["printers", "inks", "laser_inks", "papers"]) {
    const product = { category, name: `Name | ${SITE_NAME}`, description: "Existing description" };
    for (const seoTitle of [undefined, null, "", "   "]) {
      const result = productMetadata({ ...product, seoTitle }, "/fixture");
      assert.equal(result.title, `${product.name} | ${SITE_NAME}`);
      assert.equal(result.openGraph.title, result.title);
      assert.equal(result.twitter.title, result.title);
    }
    assert.equal(productMetadata({ ...product, seoTitle: `Custom | ${SITE_NAME}` }, "/fixture").title, `Custom | ${SITE_NAME}`);
  }
});
