export const BLOG_CONTENT_BYTES = 512 * 1024;

export class BlogContentError extends Error {
  readonly status: number;
  readonly articleId?: string;

  constructor(message: string, status = 422, articleId?: string) {
    super(message);
    this.status = status;
    this.articleId = articleId;
  }
}

export type BlogMark = { type: string; attrs?: Record<string, string> };
export type BlogNode = {
  type: string;
  attrs?: Record<string, string | number | null>;
  content?: BlogNode[];
  text?: string;
  marks?: BlogMark[];
};
export type BlogBody = { version: 1; doc: BlogNode };

const block = ["paragraph", "heading", "orderedList", "bulletList", "blockquote", "table", "image"];
const inline = ["text", "hardBreak"];
const children: Record<string, readonly string[]> = {
  doc: block, paragraph: inline, heading: inline, blockquote: block,
  orderedList: ["listItem"], bulletList: ["listItem"], listItem: block, table: ["tableRow"],
  tableRow: ["tableHeader", "tableCell"], tableHeader: block, tableCell: block,
  text: [], hardBreak: [], image: [],
};
const marks = ["bold", "italic", "strike", "underline", "link"];
const alignment = ["left", "right", "center", "justify"];
const encoder = new TextEncoder();

export function contentRecord(value: unknown, allowed: readonly string[], path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail(path, "يجب أن يكون كائناً");
  const entry = value as Record<string, unknown>;
  if (Object.keys(entry).some((key) => !allowed.includes(key))) return fail(path, "يتضمن حقولاً غير مدعومة");
  return entry;
}

function fail(path: string, message: string): never {
  throw new BlogContentError(path + " — " + message);
}

export function mediaId(value: unknown, path: string) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) return fail(path, "معرّف وسائط غير صالح");
  return value.toLowerCase();
}

export function safeBlogLink(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048 || /[\s\\\p{Cc}\p{Cf}]/u.test(value)) return false;
  let decoded = value;
  try {
    for (let pass = 0; pass < 8 && /%[0-9a-f]{2}/i.test(decoded); pass++) {
      decoded = decodeURIComponent(decoded);
      if (/[\s\\\p{Cc}\p{Cf}]/u.test(decoded) || decoded.startsWith("//")) return false;
    }
  } catch { return false; }
  if (/%[0-9a-f]{2}/i.test(decoded)) return false;
  if (value.startsWith("#")) return /^#[\p{L}\p{N}_-]+$/u.test(decoded);
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return /^https:\/\//i.test(value) && url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

function cleanMarks(value: unknown, path: string): BlogMark[] {
  if (!Array.isArray(value) || value.length > marks.length) return fail(path, "تنسيقات النص غير صالحة");
  const seen = new Set<string>();
  return value.map((raw, index) => {
    const where = path + "[" + index + "]";
    const mark = contentRecord(raw, ["type", "attrs"], where);
    if (typeof mark.type !== "string" || !marks.includes(mark.type) || seen.has(mark.type)) return fail(where, "تنسيق مكرر أو غير مدعوم");
    seen.add(mark.type);
    if (mark.type !== "link") {
      if (mark.attrs !== undefined) contentRecord(mark.attrs, [], where);
      return { type: mark.type };
    }
    const attrs = contentRecord(mark.attrs, ["href", "target", "rel", "class", "title"], where);
    if (!safeBlogLink(attrs.href) || (attrs.target != null && attrs.target !== "_blank" && attrs.target !== "_self")
      || (attrs.rel != null && attrs.rel !== "noopener noreferrer nofollow") || attrs.class != null || attrs.title != null) {
      return fail(where, "استخدم مساراً داخلياً أو رابط HTTPS آمناً");
    }
    return { type: "link", attrs: { href: attrs.href } };
  });
}

export function validateBlogBody(value: unknown): BlogBody {
  const body = contentRecord(value, ["version", "doc"], "body");
  if (body.version !== 1) return fail("version", "يدعم النظام الإصدار 1 فقط");
  let nodes = 0;
  const slots = new Set<string>();

  function node(raw: unknown, allowed: readonly string[], path: string, depth: number): BlogNode {
    if (++nodes > 2000 || depth > 12) return fail(path, "يتجاوز الحد الأقصى للعقد أو العمق");
    const entry = contentRecord(raw, ["type", "content", "attrs", "text", "marks"], path);
    if (typeof entry.type !== "string" || !allowed.includes(entry.type)) return fail(path, "نوع المحتوى غير مدعوم هنا");
    const type = entry.type;
    const result: BlogNode = { type };
    const keys = type === "heading" ? ["level", "textAlign", "dir"] : type === "paragraph" ? ["textAlign", "dir"]
      : type === "orderedList" ? ["start", "type"] : type === "image" ? ["id", "assetId", "alt"]
      : type === "tableCell" || type === "tableHeader" ? ["colspan", "rowspan", "colwidth", "align"] : [];
    const attrs = entry.attrs === undefined ? {} : contentRecord(entry.attrs, keys, path + ".attrs");
    const clean: NonNullable<BlogNode["attrs"]> = {};
    if (type === "heading") {
      if (typeof attrs.level !== "number" || ![2, 3, 4].includes(attrs.level)) return fail(path, "استخدم H2 أو H3 أو H4");
      clean.level = attrs.level;
    }
    if (attrs.dir != null) {
      if (typeof attrs.dir !== "string" || !["rtl", "ltr", "auto"].includes(attrs.dir)) return fail(path, "اتجاه النص غير صالح");
      clean.dir = attrs.dir;
    }
    if (attrs.textAlign != null) {
      if (typeof attrs.textAlign !== "string" || !alignment.includes(attrs.textAlign)) return fail(path, "محاذاة النص غير صالحة");
      clean.textAlign = attrs.textAlign;
    }
    if (type === "orderedList") {
      if (attrs.start != null) {
        if (typeof attrs.start !== "number" || !Number.isSafeInteger(attrs.start) || attrs.start < 1 || attrs.start > 10000) return fail(path, "بداية الترقيم غير صالحة");
        if (attrs.start !== 1) clean.start = attrs.start;
      }
      if (attrs.type != null && attrs.type !== "1") return fail(path, "يدعم V1 الترقيم العددي");
    }
    if (type === "tableCell" || type === "tableHeader") {
      if ((attrs.colspan != null && attrs.colspan !== 1) || (attrs.rowspan != null && attrs.rowspan !== 1)
        || (attrs.colwidth != null && (!Array.isArray(attrs.colwidth) || attrs.colwidth.length !== 1 || typeof attrs.colwidth[0] !== "number"
          || !Number.isSafeInteger(attrs.colwidth[0]) || attrs.colwidth[0] < 1 || attrs.colwidth[0] > 2000))) return fail(path, "استخدم خلايا مستطيلة غير مدمجة");
      if (attrs.align != null) {
        if (typeof attrs.align !== "string" || !alignment.includes(attrs.align)) return fail(path, "محاذاة الخلية غير صالحة");
        clean.align = attrs.align;
      }
    }
    if (type === "image") {
      const id = attrs.id;
      if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(id) || id === "cover" || slots.has(id)) return fail(path, "معرّف موضع الصورة غير صالح أو مكرر");
      slots.add(id);
      if (slots.size > 50) return fail(path, "الحد الأقصى 50 صورة في المقال");
      clean.id = id;
      clean.assetId = mediaId(attrs.assetId, path + ".assetId");
      if (attrs.alt != null) {
        if (typeof attrs.alt !== "string" || attrs.alt.length > 180) return fail(path, "النص البديل للصورة يتجاوز الحد");
        clean.alt = attrs.alt;
      }
    }
    if (Object.keys(clean).length) result.attrs = clean;

    if (type === "text") {
      if (typeof entry.text !== "string" || !entry.text.length || entry.text.includes("\u0000")) return fail(path, "عقدة النص غير صالحة");
      result.text = entry.text;
    } else if (entry.text !== undefined) return fail(path, "النص مسموح داخل عقدة text فقط");
    if (entry.marks !== undefined) {
      if (!inline.includes(type)) return fail(path, "التنسيق مسموح داخل السطر فقط");
      const applied = cleanMarks(entry.marks, path + ".marks");
      if (applied.length) result.marks = applied;
    }
    if (entry.content !== undefined) {
      if (!Array.isArray(entry.content) || !children[type].length) return fail(path, "بنية العقدة غير صالحة");
      result.content = entry.content.map((item, index) => node(item, children[type], path + ".content[" + index + "]", depth + 1));
    }
    const nested = result.content ?? [];
    if ((type === "table" && (nested.length < 1 || nested.length > 30 || nested.some(row => row.content?.length !== nested[0].content?.length)))
      || (type === "tableRow" && (nested.length < 1 || nested.length > 12))
      || (["orderedList", "bulletList", "blockquote", "tableCell", "tableHeader"].includes(type) && nested.length === 0)
      || (type === "listItem" && nested[0]?.type !== "paragraph")) return fail(path, "أكمل بنية القائمة أو الجدول أو الاقتباس");
    if (type === "doc" && !nested.length) result.content = [{ type: "paragraph" }];
    return result;
  }

  const result: BlogBody = { version: 1, doc: node(body.doc, ["doc"], "doc", 0) };
  if (encoder.encode(JSON.stringify(result)).byteLength > BLOG_CONTENT_BYTES) return fail("doc", "المحتوى يتجاوز 512 KiB");
  return result;
}

export function blogMediaIds(node: BlogNode): string[] {
  return node.type === "image" ? [String(node.attrs?.assetId)] : (node.content ?? []).flatMap(blogMediaIds);
}

function field(value: unknown, name: string, max: number, empty = false) {
  if (typeof value !== "string" || value.length > max || (!empty && !value.trim()) || value.includes("\u0000")) {
    throw new BlogContentError(name + " — حقل نصي غير صالح");
  }
  return value.trim();
}

export function parseBlogImport(value: unknown) {
  const item = contentRecord(value, ["version", "sourceId", "title", "author", "categorySlug", "doc", "excerpt", "productIds", "cover"], "import");
  const body = validateBlogBody({ version: item.version, doc: item.doc });
  const sourceId = field(item.sourceId, "sourceId", 128);
  const categorySlug = field(item.categorySlug, "categorySlug", 100);
  if (!/^[A-Za-z0-9._-]+$/.test(sourceId)) throw new BlogContentError("sourceId — استخدم حروف ASCII وأرقاماً أو . _ -");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(categorySlug)) throw new BlogContentError("categorySlug — الاسم المختصر غير صالح");
  const list = item.productIds === undefined ? [] : item.productIds;
  if (!Array.isArray(list) || list.length > 20) throw new BlogContentError("productIds — الحد 20 منتجاً");
  const productIds = list.map((value, index) => {
    const id = field(value, "productIds[" + index + "]", 19);
    if (!/^[1-9][0-9]*$/.test(id) || BigInt(id) > BigInt("9223372036854775807")) throw new BlogContentError("productIds — استخدم معرّفات عشرية موجبة");
    return id;
  });
  if (new Set(productIds).size !== productIds.length) throw new BlogContentError("productIds — توجد مراجع مكررة");
  const cover = item.cover === undefined ? null : contentRecord(item.cover, ["assetId", "alt"], "cover");
  return {
    sourceId, categorySlug, body, productIds,
    title: field(item.title, "title", 160),
    author: field(item.author, "author", 120),
    excerpt: item.excerpt === undefined ? "" : field(item.excerpt, "excerpt", 300, true),
    coverId: cover ? mediaId(cover.assetId, "cover.assetId") : null,
    coverAlt: cover?.alt === undefined ? null : field(cover.alt, "cover.alt", 180, true),
  };
}

export async function readBoundedBlogJson(request: Request, limit = BLOG_CONTENT_BYTES): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length")) > limit) {
    throw new BlogContentError("حجم الطلب يتجاوز الحد المسموح", 413);
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let source = "";
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new BlogContentError("حجم الطلب يتجاوز الحد المسموح", 413);
      source += decoder.decode(value, { stream: true });
    }
    source += decoder.decode();
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error instanceof BlogContentError) throw error;
    throw new BlogContentError("استخدم نص JSON بترميز UTF-8");
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(source);
}
