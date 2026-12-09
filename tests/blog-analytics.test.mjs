import assert from "node:assert/strict";
import test from "node:test";

test("GA events require consent, reuse the Google tag and exclude preview and query details", async () => {
  process.env.NEXT_PUBLIC_BLOG_GA_ID = "G-TEST1234";
  const events = [];
  const prefs = new Map();
  const mocks = {
    localStorage: { getItem: key => prefs.get(key), setItem: (key, value) => prefs.set(key, value) },
    location: { origin: "https://example.test", pathname: "/blog", search: "?q=private" },
    window: { dispatchEvent() {}, gtag: (...args) => events.push(args) },
  };
  const originals = Object.fromEntries(Object.keys(mocks).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  try {
    for (const [key, value] of Object.entries(mocks)) Object.defineProperty(globalThis, key, { value, configurable: true });
    const { trackBlog, setBlogConsent } = await import("../lib/blog-analytics.ts");
    assert.equal(trackBlog("article_view"), false);
    setBlogConsent(true);
    assert.equal(trackBlog("blog_product_click", { slug: "دليل", product: "42" }), true);
    assert.equal(events[0][1], "blog_product_click");
    assert.equal(events[0][2].product_id, "42");
    assert.equal(events[0][2].page_referrer, "");
    assert.ok(!JSON.stringify(events).includes("private"));
    for (const event of ["blog_whatsapp_click", "blog_sales_click", "blog_related_click", "blog_share", "blog_search", "article_engaged"]) {
      assert.equal(trackBlog(event), true);
    }
    mocks.location.pathname = "/admin/blog/preview/id";
    assert.equal(trackBlog("article_view"), false);
    mocks.location.pathname = "/blog";
    setBlogConsent(false);
    assert.equal(trackBlog("article_view"), false);
    assert.equal(events.length, 7);
  } finally {
    for (const key of Object.keys(mocks)) {
      if (originals[key]) Object.defineProperty(globalThis, key, originals[key]);
      else delete globalThis[key];
    }
    delete process.env.NEXT_PUBLIC_BLOG_GA_ID;
  }
});
