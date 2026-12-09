import BlogBreadcrumb from "./breadcrumb";
import BlogLink from "./blog-link";

export default function BlogNotFound() {
  return <div className="container blog-listing"><BlogBreadcrumb />
    <section className="blog-message"><h1>صفحة المدوّنة غير متاحة</h1><p>تحقّق من رابط الفئة أو رقم الصفحة أو عبارة البحث.</p>
      <p><BlogLink href="/blog">عرض جميع المقالات</BlogLink></p></section>
  </div>;
}
