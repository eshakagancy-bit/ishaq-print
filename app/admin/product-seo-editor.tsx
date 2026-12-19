import type { StoredProduct } from "../site-defaults";
import { PRODUCT_SEO_LIMITS, SITE_URL, productSeoText } from "../seo";

type Props = {
  product: StoredProduct;
  onChange: (patch: Pick<StoredProduct, "seoTitle" | "seoDescription">) => void;
};

export default function ProductSeoEditor({ product, onChange }: Props) {
  const title = product.seoTitle ?? "";
  const description = product.seoDescription ?? "";
  const preview = productSeoText(product);

  return (
    <fieldset className="printer-specifications-editor product-seo-editor" dir="rtl">
      <legend>تحسين الظهور في البحث (SEO)</legend>
      <p className="admin-help-text">حقول اختيارية. عند ترك أي حقل فارغًا، تُستخدم القيمة التلقائية المقابلة.</p>
      <label>
        عنوان SEO
        <input dir="auto" value={title} maxLength={PRODUCT_SEO_LIMITS.title}
          aria-describedby="product-seo-title-guidance" onChange={(event) => onChange({ seoTitle: event.target.value })} />
        <small id="product-seo-title-guidance" className="admin-help-text">اقتراح تحريري: نحو 60 حرفًا للعنوان المعروض، بما فيها اسم الوكالة.</small>
        <span className="description-counter" dir="ltr">{title.length} / {PRODUCT_SEO_LIMITS.title}</span>
      </label>
      <label>
        وصف SEO
        <textarea dir="auto" rows={3} value={description} maxLength={PRODUCT_SEO_LIMITS.description}
          aria-describedby="product-seo-description-guidance" onChange={(event) => onChange({ seoDescription: event.target.value })} />
        <small id="product-seo-description-guidance" className="admin-help-text">اقتراح تحريري: وصف موجز يصل إلى نحو 160 حرفًا.</small>
        <span className="description-counter" dir="ltr">{description.length} / {PRODUCT_SEO_LIMITS.description}</span>
      </label>
      <div className="product-seo-preview">
        <strong>معاينة تقريبية لنتيجة بحث Google</strong>
        <small dir="ltr">{new URL(SITE_URL).hostname}</small>
        <b dir="auto">{preview.title}</b>
        <p dir="auto">{preview.description}</p>
        <small>قد يعرض Google عنوانًا أو وصفًا مختلفًا.</small>
      </div>
    </fieldset>
  );
}
