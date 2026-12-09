import type { Metadata } from "next";
import { publicMetadata, SITE_NAME } from "../seo";
import { absoluteSiteUrl } from "../structured-data";

export const unavailableBlogMetadata: Metadata = {
  title: `المدوّنة | ${SITE_NAME}`,
  description: null,
  authors: [],
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
  robots: { index: false, follow: true },
};

export function publicBlogMetadata(options: Parameters<typeof publicMetadata>[0]): Metadata {
  const meta = publicMetadata(options);
  const url = absoluteSiteUrl(options.path);
  return { ...meta, alternates: { canonical: url }, openGraph: { ...meta.openGraph, url } };
}
