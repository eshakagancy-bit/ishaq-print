import type { Metadata } from "next";
import type { StoredProduct } from "./site-defaults";
import { SITE_NAME } from "./seo-constants.js";

export { SITE_NAME, SITE_URL } from "./seo-constants.js";
export const DEFAULT_SOCIAL_IMAGE = "/brand/eshak-logo.png";
export const PRODUCT_SEO_LIMITS = { title: 200, description: 500 } as const;

type ProductSeoFields = Pick<StoredProduct, "name" | "description" | "category" | "paperSpecifications" | "seoTitle" | "seoDescription">;

export function productSeoText(product: ProductSeoFields) {
  const name = (product.category === "papers" && product.paperSpecifications?.nameEn?.trim()) || product.name;
  const customTitle = product.seoTitle?.trim();
  if (!customTitle) return { title: `${name} | ${SITE_NAME}`, description: product.seoDescription?.trim() || product.description || `تفاصيل ومواصفات ${name}` };
  const baseTitle = customTitle;
  const titleParts = baseTitle.split("|");
  // Collapse existing agency suffixes, while leaving the rest of the title intact.
  const hasAgencySuffix = titleParts.at(-1)?.trim() === SITE_NAME;
  while (titleParts.at(-1)?.trim() === SITE_NAME) titleParts.pop();
  const title = titleParts.length
    ? `${hasAgencySuffix ? titleParts.join("|").trimEnd() : baseTitle} | ${SITE_NAME}`
    : SITE_NAME;
  return {
    title,
    description: product.seoDescription?.trim() || product.description || `تفاصيل ومواصفات ${name}`,
  };
}

export function productMetadata(product: ProductSeoFields, path: string, image?: string): Metadata {
  return publicMetadata({ ...productSeoText(product), path, image });
}

type PublicMetadataInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
};

export function publicMetadata({ title, description, path, image = DEFAULT_SOCIAL_IMAGE }: PublicMetadataInput): Metadata {
  const canonicalPath = path.startsWith("/") ? path : `/${path}`;
  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      siteName: SITE_NAME,
      locale: "ar_YE",
      type: "website",
      images: [{ url: image, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
