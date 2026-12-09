"use client";

import { trackBlog } from "../../lib/blog-analytics";
import { useEffect, useState } from "react";

export function BlogNavigationStatus() {
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const main = document.getElementById("main-content");
    function follow(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-blog-navigation]") : null;
      if (link && link.href !== location.href) setPending(true);
    }
    function search(event: SubmitEvent) {
      if (!event.defaultPrevented && event.target instanceof HTMLFormElement && event.target.matches("[data-blog-navigation]")) { setPending(true); trackBlog("blog_search", { location: "listing" }); }
    }
    function reset(event: PageTransitionEvent) {
      if (event.persisted) location.reload();
      else setPending(false);
    }
    main?.addEventListener("click", follow);
    main?.addEventListener("submit", search);
    window.addEventListener("pageshow", reset);
    return () => {
      main?.removeEventListener("click", follow);
      main?.removeEventListener("submit", search);
      window.removeEventListener("pageshow", reset);
    };
  }, []);

  return <div className="blog-navigation-status" role="status">{pending && <span>جارٍ التحميل…</span>}</div>;
}
