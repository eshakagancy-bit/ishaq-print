"use client";

export default function BlogError() {
  return <div className="container blog-listing"><section className="blog-message" role="alert">
    <h1>تعذّر تحميل المدوّنة</h1><p>حاول إعادة تحميل الصفحة.</p>
    <button className="blog-button blog-button-primary" type="button" onClick={() => location.reload()}>إعادة التحميل</button>
  </section></div>;
}
