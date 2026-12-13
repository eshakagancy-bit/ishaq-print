import { getHeroData, getHomeData } from "../lib/site-database";
import { applyDefaultHeroCategoriesCta } from "./hero-cta";
import HomeClient from "./home-client";
import StorefrontBlogArticles from "./storefront-blog-articles";
import { isPublicCategoryEnabled, isPublicCategoryUrl } from "./public-categories";
import {
  defaultHeroSettings,
  defaultHeroSlides,
} from "./site-defaults";
import { buildHomeStructuredData, jsonLdScriptProps } from "./structured-data";
import { publicBusinessSchedule } from "./business-hours";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function Home() {
  const [siteData, heroData] = await Promise.all([
    getHomeData(),
    getHeroData(true).catch(() => ({
      slides: defaultHeroSlides,
      settings: defaultHeroSettings,
    })),
  ]);
  const publicHeroSlides = heroData.slides.filter((slide) =>
    isPublicCategoryUrl(slide.primaryButtonUrl) && isPublicCategoryUrl(slide.secondaryButtonUrl)
  ).map((slide) => applyDefaultHeroCategoriesCta(slide, defaultHeroSlides));
  const fallbackHeroSlides = defaultHeroSlides.filter((slide) =>
    isPublicCategoryUrl(slide.primaryButtonUrl) && isPublicCategoryUrl(slide.secondaryButtonUrl)
  );

  return <>
    <script {...jsonLdScriptProps(buildHomeStructuredData(siteData.settings, publicBusinessSchedule(siteData.settings)))} />
    <HomeClient
      initialSettings={siteData.settings}
      initialProducts={siteData.products.filter((product) => isPublicCategoryEnabled(product.category))}
      initialHeroSlides={publicHeroSlides.length ? publicHeroSlides : fallbackHeroSlides}
      initialHeroSettings={heroData.settings}
      latestArticles={<StorefrontBlogArticles />}
    />
  </>;
}
