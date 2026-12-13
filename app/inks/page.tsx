import StorefrontBlogArticles from "../storefront-blog-articles";
import { notFound } from "next/navigation";
import { getCategoryData } from "../../lib/site-database";
import CategoryProductsClient from "../category-products-client";
import { isPublicCategoryEnabled } from "../public-categories";
import CategoryIntro, { categoryMetadata } from "../category-intro";

export const metadata = categoryMetadata("inks");

export const dynamic = "force-dynamic";
export default async function InksPage() {
  if (!isPublicCategoryEnabled("inks")) notFound();
  const data = await getCategoryData("inks");
  return <CategoryProductsClient category="inks" products={data.products} settings={data.settings} introduction={<CategoryIntro category="inks" />} relatedArticles={<StorefrontBlogArticles target="inks" />} />;
}
