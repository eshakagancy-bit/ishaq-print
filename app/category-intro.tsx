import Link from "next/link";
import { PUBLIC_CATEGORY_DETAILS, type PublicEnabledCategory } from "./public-categories";
import { publicMetadata, SITE_NAME } from "./seo";
import { buildBreadcrumbStructuredData, jsonLdScriptProps } from "./structured-data";

const categoryCopy = {
  printers: {
    heading: "طابعات إبسون في صنعاء",
    title: "طابعات إبسون في صنعاء واليمن",
    description: "تصفح طابعات EPSON في صنعاء للمنزل والمكاتب والشركات. قارن موديلات EcoTank وWorkForce حسب الاستخدام واطلب عرض سعر، مع التوصيل إلى جميع محافظات اليمن.",
    introduction: "اختر طابعة EPSON للمنزل أو المكتب أو الشركة. قارن موديلات EcoTank وWorkForce بحسب الوظائف وحجم العمل، ثم استفسر عن السعر والتوفر أو زرنا في شارع صخر بصنعاء.",
    links: [{ href: "/blog/epson-office-printers", label: "دليل طابعات المكاتب والشركات" }, { href: "/#contact", label: "موقع المعرض والتواصل" }],
  },
  inks: {
    heading: "أحبار طابعات إبسون في صنعاء",
    title: "أحبار إبسون والأحبار المتوافقة في اليمن",
    description: "تصفح أحبار طابعات إبسون والأحبار المتوافقة في صنعاء. ابحث برقم القطعة أو موديل الطابعة واستفسر عن التوفر والتوصيل إلى محافظات اليمن.",
    introduction: "اعثر على الحبر المناسب لطابعتك بالبحث عن الموديل أو رقم القطعة. راجع العلامة والتوافق وعدد الألوان في صفحة المنتج قبل طلب الحبر والتوصيل في اليمن.",
    links: [{ href: "/blog/epson-ink-selection", label: "دليل اختيار الحبر لطابعات EPSON" }, { href: "/laser-inks", label: "أحبار طابعات الليزر" }],
  },
  papers: {
    heading: "أوراق الطباعة والتصوير",
    title: "أوراق الطباعة والتصوير في اليمن",
    description: "استعرض أوراق الصور والأوراق المطفية واللامعة وورق السبليميشن. قارن المقاس والوزن ونوع السطح قبل الطلب من صنعاء.",
    introduction: "قارن أوراق الصور والسبليميشن والخيارات المكتبية بالمقاس والوزن ونوع السطح، وراجع توافق الورق مع طابعتك قبل الطلب.",
    links: [{ href: "/blog/glossy-vs-matte-paper", label: "الفرق بين الورق اللامع والمطفي" }],
  },
  laser_inks: {
    heading: "أحبار طابعات الليزر",
    title: "أحبار طابعات الليزر في اليمن",
    description: "تصفح خراطيش وأحبار طابعات الليزر المتاحة في صنعاء. ابحث برقم القطعة أو موديل الطابعة وقارن الألوان المتوافقة قبل الاستفسار.",
    introduction: "ابحث عن خرطوشة الليزر برقم القطعة أو موديل الطابعة. تعرض صفحات المنتجات الموديلات والألوان المتوافقة لتتمكن من تأكيد اختيارك قبل الطلب.",
    links: [{ href: "/blog/laser-toner-guide", label: "دليل اختيار خرطوشة الليزر" }],
  },
} satisfies Record<PublicEnabledCategory, {
  heading: string; title: string; description: string; introduction: string; links: { href: string; label: string }[];
}>;

export function categoryMetadata(category: PublicEnabledCategory) {
  const { title, description } = categoryCopy[category];
  return publicMetadata({ title: `${title} | ${SITE_NAME}`, description, path: PUBLIC_CATEGORY_DETAILS[category].href });
}

export default function CategoryIntro({ category }: { category: PublicEnabledCategory }) {
  const { label, href } = PUBLIC_CATEGORY_DETAILS[category];
  const { heading, introduction, links } = categoryCopy[category];
  return <>
    <script {...jsonLdScriptProps(buildBreadcrumbStructuredData([{ name: "الرئيسية", path: "/" }, { name: label, path: href }]))} />
    <nav className="collection-breadcrumb" aria-label="مسار الصفحة"><Link href="/">الرئيسية</Link><span aria-hidden="true">/</span><b>{label}</b></nav>
    <div className="category-products-title"><div>
      <h1>{heading}</h1>
      <p>{introduction}</p>
      <div className="category-intro-links">{links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}</div>
    </div></div>
  </>;
}
