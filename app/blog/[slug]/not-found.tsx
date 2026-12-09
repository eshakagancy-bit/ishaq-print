import BlogBreadcrumb from "../breadcrumb";
import BlogLink from "../blog-link";

export default function ArticleNotFound() {
  return <div className="container blog-listing"><BlogBreadcrumb />
    <section className="blog-message"><h1>المقال غير متاح</h1><p><BlogLink href="/blog">العودة إلى المدوّنة</BlogLink></p></section>
  </div>;
}
