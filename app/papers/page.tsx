import StorefrontBlogArticles from "../storefront-blog-articles";
import { notFound } from "next/navigation";
import { getCategoryData } from "../../lib/site-database";
import CategoryProductsClient from "../category-products-client";
import { isPublicCategoryEnabled } from "../public-categories";
import CategoryIntro, { categoryMetadata } from "../category-intro";

export const metadata = categoryMetadata("papers");

export const dynamic = "force-dynamic";
export default async function PapersPage() {
  if (!isPublicCategoryEnabled("papers")) notFound();
  const data = await getCategoryData("papers");
  return <CategoryProductsClient category="papers" products={data.products} settings={data.settings} introduction={<CategoryIntro category="papers" />} relatedArticles={<StorefrontBlogArticles target="papers" />} />;
}
