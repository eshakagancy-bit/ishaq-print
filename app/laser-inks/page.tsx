import StorefrontBlogArticles from "../storefront-blog-articles";
import { notFound } from "next/navigation";
import { getCategoryData } from "../../lib/site-database";
import CategoryProductsClient from "../category-products-client";
import { isPublicCategoryEnabled } from "../public-categories";
import CategoryIntro, { categoryMetadata } from "../category-intro";

export const metadata = categoryMetadata("laser_inks");

export const dynamic = "force-dynamic";

export default async function LaserInksPage() {
  if (!isPublicCategoryEnabled("laser_inks")) notFound();
  const data = await getCategoryData("laser_inks");
  return <CategoryProductsClient category="laser_inks" products={data.products} settings={data.settings} introduction={<CategoryIntro category="laser_inks" />} relatedArticles={<StorefrontBlogArticles target="laser_inks" />} />;
}
