"use client";

import { trackBlog } from "../../../lib/blog-analytics";
import { useEffect, useRef, useState } from "react";

export function BlogReadingProgress() {
  const progressBar = useRef<HTMLProgressElement>(null);

  useEffect(() => {
    const article = document.getElementById("blog-reading");
    const bar = progressBar.current;
    if (!article || !bar) return;
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const bounds = article.getBoundingClientRect();
        const top = bounds.top + window.scrollY;
        const distance = Math.max(1, bounds.height - window.innerHeight);
        const progress = Math.round(100 * (window.scrollY - top) / distance);
        bar.value = Math.max(0, Math.min(100, progress));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(article);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <progress ref={progressBar} className="blog-reading-progress" value={0} max={100} aria-label="التقدّم في القراءة" />;
}

export function BlogCopyLink({ url, slug }: { url: string; slug: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied"); trackBlog("blog_share", { slug, method: "copy" });
    } catch {
      setStatus("failed");
    }
  }

  return <>
    <button className="blog-button" type="button" onClick={copyLink}>نسخ الرابط</button>
    <span className="blog-copy-status" role="status">{status === "copied" ? "تم نسخ رابط المقال" : status === "failed" ? "يمكنك نسخ الرابط من الحقل التالي" : ""}</span>
    {status === "failed" && <input type="url" dir="ltr" aria-label="رابط المقال" readOnly value={url} onFocus={(event) => event.target.select()} />}
  </>;
}
