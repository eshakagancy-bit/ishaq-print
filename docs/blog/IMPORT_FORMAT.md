# استيراد مقالات المدوّنة — JSON V1

من `/admin` افتح **المدوّنة ← استيراد مقال**. الصق كائن JSON واحداً أو اختر ملف UTF-8، ثم اختر **التحقق من الملف**. راجع العنوان والفئة وعدد المراجع وأي تحذير. اختر **استيراد كمسودة** لفتحها في المحرر ومراجعتها يدوياً.

- الحقول اللازمة هي `version: 1` و`sourceId` و`title` و`author` و`categorySlug` و`doc`. اسم المصدر ثابت وفريد بطول 1–128 من حروف ASCII وأرقام و`. _ -`. الحد للعنوان 160 حرفاً وللكاتب 120.
- الحقول الاختيارية هي `excerpt` حتى 300 حرف و`productIds` حتى 20 سلسلة عشرية موجبة فريدة تطابق `products.id` و`cover` بكائن يحمل `assetId` من نوع UUID و`alt` اختيارياً. يجب وجود الفئة بالاسم المختصر وأن تكون نشطة، ووجود الوسائط بحالة `ready`. مرجع الصورة داخل النص هو `image` بخصائص `id` فريد داخل الوثيقة غير `cover`، و`assetId`، و`alt` اختياري حتى 180 حرفاً. الحد 50 صورة داخل النص.
- الحد 512 KiB و2,000 عقدة وعمق 12. الأنواع `doc` و`paragraph` و`heading` (المستويات 2–4) و`text` و`hardBreak` و`blockquote` و`bulletList` و`orderedList` و`listItem` و`table` و`tableRow` و`tableHeader` و`tableCell` و`image`. يبدأ `listItem` بفقرة. الجداول مستطيلة حتى 30 صفاً و12 عموداً، بخلايا غير مدمجة.
- تنسيقات النص `bold` و`italic` و`strike` و`underline` و`link`. الرابط يحمل `href` لمسار محلي يبدأ بـ`/` أو رابط HTTPS أو مرساة محلية آمنة. خصائص الفقرة والعنوان تدعم `dir` بقيم `rtl/ltr/auto` و`textAlign` بقيم `left/right/center/justify`. القائمة العددية تدعم `start`. تُرفض المفاتيح الأخرى وHTML الخام وعناوين H1 وروابط الصور الخارجية.
- يحفظ الاستيراد المقال وعلاقاته بمعاملة واحدة. يفحص النظام تكرار `sourceId` ويحذر عند تطابق العنوان. يولّد النظام الرابط المختصر عند اعتماد النشر وفق قواعد حجز الروابط الحالية.

## مثال أدنى

```json
{
  "version": 1,
  "sourceId": "demo-buying-guide-01",
  "title": "اختيار طابعة مكتبية",
  "author": "فريق التحرير",
  "categorySlug": "buying-guides",
  "doc": {"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"ابدأ بمراجعة حجم الطباعة الشهري."}]}]}
}
```

## مثال جدول مقارنة

المعرّف `501` من بيانات الاختبار الاصطناعية. استبدله بمعرّف منتج موجود في البيئة التي تستورد إليها. يجب إنشاء فئة `buying-guides` مسبقاً من الإدارة.

```json
{
  "version": 1,
  "sourceId": "demo-table-guide-01",
  "title": "مقارنة احتياجات الطباعة",
  "author": "فريق التحرير",
  "categorySlug": "buying-guides",
  "productIds": ["501"],
  "doc": {
    "type": "doc",
    "content": [
      {"type":"heading","attrs":{"level":2,"dir":"rtl"},"content":[{"type":"text","text":"الاستخدام المكتبي"}]},
      {"type":"paragraph","content":[{"type":"text","text":"تصفح الطابعات","marks":[{"type":"link","attrs":{"href":"/printers"}}]}]},
      {"type":"table","content":[
        {"type":"tableRow","content":[
          {"type":"tableHeader","content":[{"type":"paragraph","content":[{"type":"text","text":"الخيار"}]}]},
          {"type":"tableHeader","content":[{"type":"paragraph","content":[{"type":"text","text":"المقاس"}]}]}
        ]},
        {"type":"tableRow","content":[
          {"type":"tableCell","content":[{"type":"paragraph","content":[{"type":"text","text":"الحبر النافث"}]}]},
          {"type":"tableCell","content":[{"type":"paragraph","attrs":{"dir":"ltr"},"content":[{"type":"text","text":"A4"}]}]}
        ]}
      ]}
    ]
  }
}
```
