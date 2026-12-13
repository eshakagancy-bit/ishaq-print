import StorefrontBlogArticles from "../storefront-blog-articles";
import { notFound } from "next/navigation";
import { getCategoryData } from "../../lib/site-database";
import CategoryProductsClient from "../category-products-client";
import { isPublicCategoryEnabled } from "../public-categories";
import CategoryIntro, { categoryMetadata } from "../category-intro";

export const metadata = categoryMetadata("printers");

export const dynamic = "force-dynamic";
export default async function PrintersPage() {
  if (!isPublicCategoryEnabled("printers")) notFound();
  const data = await getCategoryData("printers");
  return <CategoryProductsClient category="printers" products={data.products} settings={data.settings} introduction={<CategoryIntro category="printers" />} relatedArticles={<StorefrontBlogArticles target="printers" />} />;
}
