import { resolvePrinterCategory, type PrinterCategory } from "./printer-categories";
import type { PrinterSpecifications } from "./printer-specifications";
import type { PaperSpecifications } from "./paper-specifications";
import type { InkSpecifications } from "./ink-specifications";
import type { PrinterPageContent } from "./printer-page-content";
import type { LaserInkColorMode } from "./laser-inks";
import { businessProfile } from "./business-profile.js";
import { formatArabicBusinessHours } from "./business-hours";

export type AdminLoginRateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export type SiteSettings = {
  logoImage: string;
  featureEyebrow: string;
  featureTitle: string;
  featureDescription: string;
  featureImage: string;
  maintenanceTitle: string;
  maintenanceDescription: string;
  contactKicker: string;
  contactTitle: string;
  address: string;
  salesPhone: string;
  customerServicePhone: string;
  generalWhatsapp: string;
  workDays: string;
  workHours: string;
  workWeekdays: string;
  workStartTime: string;
  workEndTime: string;
  categoryImages: CategoryImages;
  productPurchaseBenefits: ProductPurchaseBenefits;
};

export const categoryImageDefinitions = [
  { key: "printers", label: "طابعات EPSON" },
  { key: "laptops", label: "اللابتوبات" },
  { key: "engraving-presses", label: "آلات النحت والمكابس" },
  { key: "inks", label: "الأحبار" },
  { key: "papers", label: "الأوراق" },
  { key: "advertising-machines", label: "آلات الدعاية والإعلان" },
  { key: "electronics", label: "الملحقات الإلكترونية" },
  { key: "cameras", label: "الكاميرات" },
  { key: "3d-printers", label: "طابعات ثلاثية الأبعاد" },
  { key: "money-machines", label: "آلات عد وفحص النقود" },
  { key: "networks", label: "الشبكات وأجهزة الواي فاي" },
  { key: "all-products", label: "جميع المنتجات" },
] as const;

export type CategoryImageKey = typeof categoryImageDefinitions[number]["key"];
export type CategoryImages = Record<CategoryImageKey, string>;

export const defaultCategoryImages: CategoryImages = Object.fromEntries(
  categoryImageDefinitions.map(({ key }) => [key, ""]),
) as CategoryImages;

export type ProductPurchaseBenefitItem = {
  title: string;
  description: string;
};

export type ProductPurchaseBenefits = {
  title: string;
  description: string;
  items: ProductPurchaseBenefitItem[];
};

export const defaultProductPurchaseBenefits: ProductPurchaseBenefits = {
  title: `لماذا تشتري من ${businessProfile.name}؟`,
  description: `اختيار الطابعة المناسبة لا يعتمد على المواصفات فقط، بل على طبيعة استخدامك وحجم العمل الذي تحتاج إليه. في ${businessProfile.name} نساعدك على اختيار الحل المناسب لاحتياجاتك، مع توفير المنتجات والمواد الاستهلاكية والخدمات المرتبطة بها حسب المتاح.`,
  items: [
    {
      title: "مساعدة في اختيار الطابعة المناسبة",
      description: "إذا كنت محتارًا بين أكثر من موديل، يمكنك التواصل مع فريقنا لمساعدتك في مقارنة الخيارات واختيار الطابعة الأنسب لطبيعة عملك واحتياجاتك.",
    },
    {
      title: "توفير الأحبار والمواد الاستهلاكية",
      description: "نسعى إلى توفير الأحبار والمواد الاستهلاكية المتوافقة مع الطابعات المعروضة لدينا حسب التوفر، لتسهيل حصولك على احتياجات الطابعة من مكان واحد.",
    },
    {
      title: "دعم ومتابعة بعد الاختيار",
      description: "يمكنك التواصل مع فريقنا للاستفسار عن المنتج واستخدامه والخدمات المتاحة المتعلقة به، للحصول على تجربة شراء أكثر وضوحًا وسهولة.",
    },
  ],
};

export const defaultSiteSettings: SiteSettings = {
  logoImage: "/brand/eshak-logo.png",
  featureEyebrow: "حلول للشركات والمؤسسات",
  featureTitle: "من أول استشارة حتى تشغيل الطابعة",
  featureDescription: "لا نبيع جهازًا فقط؛ نساعدك على تحديد الفئة المناسبة حسب حجم العمل، مقاس الورق، وعدد المستخدمين.",
  featureImage: "/products/wf-c879r.webp",
  maintenanceTitle: "تواصل مع قسم الصيانة",
  maintenanceDescription: "للفحص والصيانة والدعم الفني، اختر أحد الرقمين، وسيُفتح تطبيق واتساب أو تطبيق الاتصال مباشرة على جهازك.",
  contactKicker: "تبحث عن جهاز أو حل مناسب لعملك؟",
  contactTitle: "دعنا نساعدك في اختيار الحل الأنسب",
  address: businessProfile.address,
  salesPhone: businessProfile.phones.sales.replace(/^\+967/, "0"),
  customerServicePhone: businessProfile.phones.customerService.slice(1),
  generalWhatsapp: businessProfile.phones.consultation.slice(1),
  workDays: businessProfile.hours.daysLabel,
  workHours: formatArabicBusinessHours(businessProfile.hours.opens, businessProfile.hours.closes),
  workWeekdays: businessProfile.hours.days,
  workStartTime: businessProfile.hours.opens,
  workEndTime: businessProfile.hours.closes,
  categoryImages: defaultCategoryImages,
  productPurchaseBenefits: defaultProductPurchaseBenefits,
};

export function normalizeLegacyArabicText(value: string) {
  return value
    .replaceAll("مجموعة إسحاق العالمية", businessProfile.name)
    .replace(/تقنيات وحلول\s{2}كبرى/g, "تقنيات وحلول متكاملة")
    .replace(new RegExp(["الإكسسوارات", "الإلكترونية"].join("\\s+"), "g"), "الملحقات الإلكترونية")
    .replace(/من جهة\s*\(الدائري\)/g, "من جهة الدائري")
    .replaceAll(
      "للفحص والصيانة والدعم الفني، اختر أحد الرقمين وسيفتح واتساب أو تطبيق الاتصال مباشرة من جهازك.",
      "للفحص والصيانة والدعم الفني، اختر أحد الرقمين، وسيُفتح تطبيق واتساب أو تطبيق الاتصال مباشرة على جهازك.",
    );
}

export function normalizeProductBrandName(value: string) {
  return value.trim();
}

export type StoredProduct = {
  id: number;
  slug?: string;
  name: string;
  family: string;
  image: string;
  images?: string[];
  category: string;
  printerCategory?: PrinterCategory;
  type: string;
  size: string;
  badge?: string;
  price?: string;
  description: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  features: string[];
  specifications?: PrinterSpecifications;
  printerPageContent?: PrinterPageContent;
  paperPageContent?: PrinterPageContent;
  paperSpecifications?: PaperSpecifications;
  inkSpecifications?: InkSpecifications;
  specificationsSourceUrl?: string;
  specificationsVerifiedAt?: string;
  sortOrder?: number;
  homeDisplayOrder?: number;
  models?: ProductModel[];
};

export type ProductModelAvailability = "in_stock" | "out_of_stock" | "on_request";

export type ProductModel = {
  id?: number;
  productId?: number;
  model: string;
  partNumber?: string;
  color?: string;
  compatibility?: string;
  availability: ProductModelAvailability;
  price?: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
  variants?: ProductModelVariant[];
};

export type ProductModelVariant = {
  id?: number;
  productModelId?: number;
  color: string;
  partNumber: string;
  availability: ProductModelAvailability;
  image?: string;
  sortOrder: number;
  isActive: boolean;
};

export type LaserInkSpecifications = {
  colorMode: LaserInkColorMode | null;
};

export type HeroSlide = {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  badgeText: string;
  imageUrl: string;
  imageAlt: string;
  primaryButtonText: string;
  primaryButtonUrl: string;
  secondaryButtonText: string;
  secondaryButtonUrl: string;
  displayOrder: number;
  isActive: boolean;
};

export type HeroSettings = {
  autoplayEnabled: boolean;
  autoplayDelay: number;
  showArrows: boolean;
  showDots: boolean;
  pauseOnHover: boolean;
};

export const defaultHeroSettings: HeroSettings = {
  autoplayEnabled: true,
  autoplayDelay: 5000,
  showArrows: true,
  showDots: true,
  pauseOnHover: true,
};

export const defaultHeroSlides: HeroSlide[] = [
  {
    id: 1,
    title: "حلول طباعة احترافية لأعمال أكثر كفاءة",
    subtitle: "حلول الطباعة",
    description: "طابعات EPSON أصلية وتقنيات متطورة تلبي احتياجات الشركات والمكاتب.",
    badgeText: "طابعات EPSON",
    imageUrl: "/products/wf-c879r.webp",
    imageAlt: "طابعة EPSON احترافية",
    primaryButtonText: "تصفح الطابعات",
    primaryButtonUrl: "#products",
    secondaryButtonText: "طلب عرض سعر",
    secondaryButtonUrl: "whatsapp",
    displayOrder: 1,
    isActive: true,
  },
  {
    id: 2,
    title: "آلات الدعاية والإعلان",
    subtitle: "الدعاية والإعلان",
    description: "حلول متكاملة للطباعة والحفر والنحت والمكابس لمشاريع الدعاية والإنتاج.",
    badgeText: "معدات احترافية",
    imageUrl: "/hero/advertising-machines.png",
    imageAlt: "معدات دعاية وإعلان احترافية",
    primaryButtonText: "استعرض المنتجات",
    primaryButtonUrl: "#products?category=advertising-machines",
    secondaryButtonText: "تواصل معنا",
    secondaryButtonUrl: "#contact",
    displayOrder: 2,
    isActive: true,
  },
  {
    id: 3,
    title: "الحلول التقنية",
    subtitle: "حلول متكاملة للطباعة ومستلزماتها",
    description: "طابعات احترافية، أوراق متخصصة، وأحبار موثوقة لمختلف احتياجات العمل والطباعة.",
    badgeText: "تقنيات متكاملة",
    imageUrl: "/hero/technology-solutions.webp",
    imageAlt: "حلول تقنية متكاملة تشمل لابتوب وشبكات وكاميرات",
    primaryButtonText: "تصفح الأقسام",
    primaryButtonUrl: "/categories",
    secondaryButtonText: "واتساب",
    secondaryButtonUrl: "whatsapp",
    displayOrder: 3,
    isActive: true,
  },
];

export const starterProducts: StoredProduct[] = [
  { id: 1, name: "Epson WorkForce Pro EM-C800RDWF", family: "Epson WorkForce Pro", image: "/products/em-c800.jpg", category: "printers", type: "متعددة الوظائف", size: "A4", badge: "الأكثر طلبًا", description: "طابعة أعمال ملونة ذكية تجمع الطباعة والنسخ والمسح والفاكس في جهاز واحد.", features: ["طباعة ملونة احترافية", "شاشة لمس سهلة", "طباعة ونسخ ومسح", "مناسبة لفرق العمل"], sortOrder: 1 },
  { id: 2, name: "EPSON WorkForce Pro WF-C579R", family: "WorkForce Pro RIPS", image: "/products/wf-c579r.jpg", category: "printers", type: "متعددة الوظائف", size: "A4", badge: "اقتصادية بالحبر", description: "حل مكتبي موثوق مصمم لأحجام الطباعة المرتفعة وتقليل مرات استبدال الحبر.", features: ["نظام حبر عالي السعة", "طباعة على الوجهين", "اتصال شبكي", "مهام متعددة"], sortOrder: 2 },
  { id: 3, name: "EPSON WorkForce Pro WF-C5390", family: "WorkForce Pro", image: "/products/wf-c5390.webp", category: "printers", type: "طباعة فقط", size: "A4", badge: "للأعمال", description: "طابعة مكتبية ملونة سريعة ومدمجة للشركات التي تحتاج إنجازًا يوميًا ثابتًا.", features: ["ألوان واضحة", "تصميم مكتبي مدمج", "تشغيل سهل", "جاهزة للشبكات"], sortOrder: 3 },
  { id: 4, name: "EPSON WorkForce Pro WF-C878R", family: "WorkForce Pro RIPS", image: "/products/wf-c878r.webp", category: "printers", type: "متعددة الوظائف", size: "A3", badge: "طباعة A3", description: "منصة أعمال متكاملة تدعم مقاسات أكبر وتلائم الإدارات ومجموعات العمل النشطة.", features: ["تدعم مقاس A3", "نظام RIPS", "ماسح وناسخ", "إدارة ورق مرنة"], sortOrder: 4 },
  { id: 5, name: "EPSON WorkForce Pro WF-C879R", family: "WorkForce Pro RIPS", image: "/products/wf-c879r.webp", category: "printers", type: "متعددة الوظائف", size: "A3", badge: "فئة احترافية", description: "طابعة متعددة الوظائف للشركات تجمع المرونة في التعامل مع الورق وكفاءة التشغيل.", features: ["طباعة A3 ملونة", "لوحة تحكم كبيرة", "سعة ورق قابلة للتوسعة", "مناسبة للأقسام"], sortOrder: 5 },
  { id: 6, name: "EPSON WorkForce Pro WF-C869R", family: "WorkForce Pro", image: "/products/wf-c869r.jpg", category: "printers", type: "متعددة الوظائف", size: "A3", description: "أداء مكتبي قوي للطباعة والنسخ والمسح مع تصميم عملي للاستخدام اليومي.", features: ["وظائف متكاملة", "واجهة استخدام واضحة", "طباعة شبكية", "مناسبة للمكاتب"], sortOrder: 6 },
  { id: 7, name: "Epson WorkForce Pro EM-C800RDWF + Tray", family: "Epson WorkForce Pro", image: "/products/em-c800-tray.jpg", category: "printers", type: "متعددة الوظائف", size: "A4", badge: "سعة إضافية", description: "نسخة مجهزة بدرج إضافي لتوفير سعة ورق أكبر واستمرارية أفضل في بيئات العمل.", features: ["درج ورق إضافي", "مهام مكتبية متكاملة", "طباعة ملونة", "إنتاجية مستمرة"], sortOrder: 7 },
].map((product) => ({
  ...product,
  name: normalizeProductBrandName(product.name),
  printerCategory: resolvePrinterCategory(undefined, product.name),
}));
