"use client";

import { useEffect } from "react";

function hasStorefrontArticles(pathname: string) {
  return pathname === "/" || /^\/(?:printers|papers|inks)(?:\/[^/]+)?$/.test(pathname) || pathname === "/laser-inks";
}

export default function StorefrontBlogHistory() {
  useEffect(() => {
    function reload() {
      document.documentElement.setAttribute("data-refreshing-blog", "");
      window.location.reload();
    }
    function restorePage(event: PageTransitionEvent) {
      if (event.persisted && (hasStorefrontArticles(location.pathname)
        || document.querySelector('.search-article-group:not([hidden])')?.closest('[aria-modal="true"]'))) reload();
    }
    function restoreRoute(event: PopStateEvent) {
      if (!hasStorefrontArticles(location.pathname)) return;
      event.stopImmediatePropagation();
      reload();
    }

    // History restoration can reuse a previous Next.js route payload.
    window.addEventListener("pageshow", restorePage);
    window.addEventListener("popstate", restoreRoute, true);
    return () => {
      window.removeEventListener("pageshow", restorePage);
      window.removeEventListener("popstate", restoreRoute, true);
    };
  }, []);

  return null;
}
