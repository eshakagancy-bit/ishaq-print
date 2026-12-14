import { BlogContentImage, type BlogDocumentImage } from "../blog-document";
import Image from "../storefront-image";
import { blogArticleHref, type PublicBlogCard } from "../../lib/blog-public";
import BlogLink from "./blog-link";

const dates = new Intl.DateTimeFormat("ar-YE-u-nu-latn", { dateStyle: "long", timeZone: "Asia/Aden" });
const numbers = new Intl.NumberFormat("ar-YE-u-nu-latn");

export function BlogDate({ date }: { date: string }) {
  return <time dateTime={date}>{dates.format(new Date(date))}</time>;
}

export function ReadingTime({ minutes }: { minutes: number }) {
  return <span>{minutes === 1 ? "دقيقة واحدة للقراءة" : `${numbers.format(minutes)} ${minutes >= 3 && minutes <= 10 ? "دقائق" : "دقيقة"} للقراءة`}</span>;
}

export function BlogCoverImage({ cover, sizes, priority }: {
  cover: BlogDocumentImage | undefined; sizes: string; priority?: boolean;
}) {
  return <div className={`blog-cover${cover ? "" : " blog-cover-placeholder"}`}>
    {!cover ? <Image src="/brand/eshak-logo.png" alt="" width={160} height={70} />
      : cover.isStatic ? <Image src={cover.url} alt={cover.alt} sizes={sizes} fill unoptimized={false}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />
      : <BlogContentImage asset={cover} alt="" sizes={sizes} priority={priority} />}
  </div>;
}

export default function BlogCard({ article, featured = false, related = false, priority = featured }: {
  article: PublicBlogCard; featured?: boolean; related?: boolean; priority?: boolean;
}) {
  const Heading = related || !featured ? "h3" : "h2";
  return <article className={`blog-card${featured ? " blog-card-featured" : ""}`}>
    <BlogCoverImage cover={article.cover} priority={priority} sizes={featured
      ? "(max-width: 620px) 94vw, (max-width: 1180px) 49vw, 630px"
      : "(max-width: 620px) 94vw, (max-width: 940px) 46vw, (max-width: 1220px) 31vw, 380px"} />
    <div className="blog-card-content">
      {featured && <p className="blog-featured-label">مقال مميّز</p>}
      <p className="blog-category"><bdi>{article.category_name}</bdi></p>
      <Heading><BlogLink data-blog-click={related ? "related" : undefined} href={blogArticleHref(article.slug)}><bdi>{article.title}</bdi></BlogLink></Heading>
      {article.summary && <p className="blog-card-summary"><bdi>{article.summary}</bdi></p>}
      <div className="blog-meta"><BlogDate date={article.first_published_at} /><ReadingTime minutes={article.reading_minutes} /></div>
      <span className="blog-read-label" aria-hidden="true">اقرأ المقال <span>←</span></span>
    </div>
  </article>;
}
