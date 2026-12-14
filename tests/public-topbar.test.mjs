import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("all public storefront headers reuse the cyan shared top bar", async () => {
  const [css, component, home, collections, categories, printer, ink, paper] = await Promise.all([
    read("app/globals.css"),
    read("app/public-topbar.tsx"),
    read("app/home-client.tsx"),
    read("app/category-products-client.tsx"),
    read("app/categories/page.tsx"),
    read("app/printers/[slug]/page.tsx"),
    read("app/inks/[slug]/page.tsx"),
    read("app/papers/[slug]/page.tsx"),
  ]);

  const background = /\.topbar \{ background:#([\da-f]{6}); color:#fff;/.exec(css)?.[1];
  assert.ok(background);
  const channels = background.match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  assert.ok(1.05 / (luminance + 0.05) >= 4.5, "topbar text must meet WCAG AA contrast");
  assert.doesNotMatch(css, /\.topbar \{ background:var\(--(?:store-)?navy\)/);
  assert.match(component, /className="topbar"/);
  for (const source of [home, collections, categories, printer, ink, paper]) {
    assert.match(source, /<PublicTopBar settings=\{/);
  }
});
