"use client";

import { useEffect, useState } from "react";
import { blogMeasurementId, hasBlogConsent, setBlogConsent, trackBlog } from "../../lib/blog-analytics";

export function BlogAnalyticsPreference() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const update = () => setEnabled(hasBlogConsent());
    window.addEventListener("ishaq-blog-analytics", update);
    const timer = setTimeout(update, 0);
    return () => { clearTimeout(timer); window.removeEventListener("ishaq-blog-analytics", update); };
  }, []);
  return blogMeasurementId && <button type="button" className="blog-button" aria-pressed={enabled}
    onClick={() => setBlogConsent(!enabled)}>قياس استخدام المدوّنة اختياري</button>;
}

const viewed = new Set<string>();
const engaged = new Set<string>();

export function BlogArticleAnalytics({ slug }: { slug: string }) {
  useEffect(() => {
    function view() {
      if (!viewed.has(slug) && trackBlog("article_view", { slug })) viewed.add(slug);
    }
    function engage() {
      if (!engaged.has(slug) && trackBlog("article_engaged", { slug })) engaged.add(slug);
    }
    function scroll() {
      requestAnimationFrame(() => {
        const progress = document.querySelector<HTMLProgressElement>(".blog-reading-progress");
        if (progress && progress.value >= 50) engage();
      });
    }
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLElement>("[data-blog-click]");
      switch (link?.dataset.blogClick) {
        case "product": trackBlog("blog_product_click", { slug, product: link.dataset.product }); break;
        case "related": trackBlog("blog_related_click", { slug }); break;
        case "sales": trackBlog("blog_sales_click", { slug }); break;
        case "whatsapp": trackBlog("blog_whatsapp_click", { slug }); break;
        case "share-whatsapp": trackBlog("blog_share", { slug, method: "whatsapp" }); break;
        case "share-facebook": trackBlog("blog_share", { slug, method: "facebook" }); break;
      }
    }
    if (!blogMeasurementId) return;
    view();
    let seconds = 0;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && hasBlogConsent() && ++seconds >= 30) engage();
    }, 1000);
    window.addEventListener("ishaq-blog-analytics", view);
    window.addEventListener("scroll", scroll, { passive: true });
    document.getElementById("main-content")?.addEventListener("click", click);
    const main = document.getElementById("main-content");
    return () => {
      clearInterval(timer);
      window.removeEventListener("ishaq-blog-analytics", view);
      window.removeEventListener("scroll", scroll);
      main?.removeEventListener("click", click);
    };
  }, [slug]);
  return null;
}
