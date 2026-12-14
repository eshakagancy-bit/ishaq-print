import assert from "node:assert/strict";
import test from "node:test";
import { isOptimizableStorefrontImage, isPreoptimizedImageSource } from "../lib/media-url.ts";

test("category image optimization preserves supported local and external formats", () => {
  for (const extension of ["webp", "avif", "png", "jpg", "gif"]) {
    assert.equal(isOptimizableStorefrontImage(`/api/media/products/example.${extension}`), true);
    assert.equal(isOptimizableStorefrontImage(`https://example.org/example.${extension}`), false);
  }
  assert.equal(isOptimizableStorefrontImage("/categories/example.png"), true);
  assert.equal(isOptimizableStorefrontImage("/api/media/products/example.webp?v=1"), false);
  assert.equal(isPreoptimizedImageSource("https://example.org/example.webp"), true);
  assert.equal(isPreoptimizedImageSource("https://example.org/example.avif"), true);
});