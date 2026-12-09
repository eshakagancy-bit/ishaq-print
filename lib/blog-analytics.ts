const configuredId = process.env.NEXT_PUBLIC_BLOG_GA_ID;
export const blogMeasurementId = configuredId && /^G-[A-Z0-9]{4,20}$/.test(configuredId) ? configuredId : undefined;
const consentKey = "ishaq-blog-analytics";
type GoogleWindow = Window & { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] };
const google = () => window as GoogleWindow;
export type BlogEvent = "article_view" | "article_engaged" | "blog_product_click" | "blog_whatsapp_click"
  | "blog_sales_click" | "blog_share" | "blog_related_click" | "blog_search";

export function hasBlogConsent() {
  try { return Boolean(blogMeasurementId && localStorage.getItem(consentKey) === "yes"); }
  catch { return false; }
}

export function setBlogConsent(enabled: boolean) {
  if (!blogMeasurementId) return;
  Object.assign(google(), { [`ga-disable-${blogMeasurementId}`]: !enabled });
  try { localStorage.setItem(consentKey, enabled ? "yes" : "no"); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(consentKey));
}

export function trackBlog(event: BlogEvent, input: { slug?: string; product?: string; location?: "listing" | "storefront"; method?: "whatsapp" | "facebook" | "copy" } = {}) {
  if (!blogMeasurementId || !hasBlogConsent() || /^\/admin(?:\/|$)/.test(location.pathname)) return false;
  try {
    const target = google();
    if (!target.gtag) {
      const layer = target.dataLayer ??= [];
      // Match the Google tag command queue format.
      // eslint-disable-next-line prefer-rest-params
      target.gtag = function () { layer.push(arguments); };
      target.gtag("js", new Date());
      target.gtag("config", blogMeasurementId, {
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        page_location: location.origin + "/blog", page_referrer: "", page_title: "Blog",
      });
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + blogMeasurementId;
      document.head.append(script);
    }
    const slug = input.slug && /^[a-z0-9\u0621-\u064a-]{1,100}$/.test(input.slug) ? input.slug : undefined;
    target.gtag("event", event, {
      send_to: blogMeasurementId, page_location: location.origin + "/blog" + (slug ? "/" + encodeURIComponent(slug) : ""),
      page_referrer: "", page_title: "Blog", article_slug: slug,
      product_id: input.product && /^[0-9]{1,20}$/.test(input.product) ? input.product : undefined,
      interaction_location: input.location, share_method: input.method,
    });
    return true;
  } catch { return false; }
}
