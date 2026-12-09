import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { BlogContentError, BLOG_CONTENT_BYTES, parseBlogImport, readBoundedBlogJson, safeBlogLink, validateBlogBody } from "../lib/blog-content.ts";

const examples = [...(await readFile(new URL("../docs/blog/IMPORT_FORMAT.md", import.meta.url), "utf8")).matchAll(/```json\s+([\s\S]*?)\s+```/g)].map((match) => JSON.parse(match[1]));

test("documented Arabic, mixed-direction and table examples pass V1 validation", () => {
  assert.equal(examples.length, 2);
  for (const source of examples) {
    const { body } = parseBlogImport(source);
    assert.deepEqual(validateBlogBody(JSON.parse(JSON.stringify(body))), body);
  }
  const representative = parseBlogImport(examples[1]);
  assert.deepEqual(representative.productIds, ["501"]);
  assert.equal(representative.body.doc.content[2].type, "table");
});

test("blog content accepts supported formatting, quotes, and registered image references", () => {
  const image = { type:"image", attrs:{ id:"figure", assetId:"00000000-0000-4000-8000-000000000001", alt:"غلاف" } };
  const text = { type:"text", text:"مرحبا EPSON", marks:[{type:"bold"},{type:"italic"},{type:"underline"},{type:"strike"}] };
  const body = { version:1, doc:{ type:"doc", content:[{type:"blockquote",content:[{type:"paragraph",attrs:{dir:"rtl",textAlign:"right"},content:[text]}]},image] } };
  assert.deepEqual(validateBlogBody(body), body);
  assert.throws(() => validateBlogBody({ ...body, doc:{...body.doc,content:[image,image]} }), BlogContentError);
  assert.throws(() => validateBlogBody({ ...body, doc:{...body.doc,content:[{...image,attrs:{...image.attrs,src:"https://example.invalid/a.png"}}]} }), BlogContentError);
});

test("blog contract rejects unknown versions, unsafe URLs and malformed references", () => {
  for (const patch of [{version:2},{publish:true},{sourceId:"bad source"},{productIds:["1","1"]},{productIds:["9223372036854775808"]},{cover:{assetId:"x"}},{categorySlug:"/bad"}]) {
    assert.throws(() => parseBlogImport({...examples[0],...patch}), BlogContentError);
  }
  for (const href of ["javascript:alert(1)","data:text/html,test","//evil.invalid","/%2fevil.invalid","/%255cevil.invalid","https://user@evil.invalid","javascript%3Afoo","https://evil.invalid/%0afoo"]) {
    assert.equal(safeBlogLink(href), false, href);
    const doc={type:"doc",content:[{type:"paragraph",content:[{type:"text",text:"link",marks:[{type:"link",attrs:{href}}]}]}]};
    assert.throws(() => validateBlogBody({version:1,doc}), BlogContentError);
  }
  for (const href of ["/printers","#تفاصيل","https://www.example.org/products"]) assert.equal(safeBlogLink(href), true);
  const root = (child) => ({version:1,doc:{type:"doc",content:[child]}});
  assert.throws(() => validateBlogBody(root({type:"heading",attrs:{level:1}})), BlogContentError);
  assert.throws(() => validateBlogBody(root({type:"paragraph",attrs:{onclick:"alert(1)"}})), BlogContentError);
  assert.throws(() => validateBlogBody(root({type:"script"})), BlogContentError);
  let nested={type:"paragraph"};
  for(let i=0;i<15;i++) nested={type:"blockquote",content:[nested]};
  assert.throws(() => validateBlogBody(root(nested)), BlogContentError);
});

test("blog HTTP reader rejects oversized streams and malformed UTF-8 or JSON", async () => {
  const url = "http://127.0.0.1/blog";
  await assert.rejects(readBoundedBlogJson(new Request(url,{method:"POST",body:"x".repeat(BLOG_CONTENT_BYTES+1)})), {status:413});
  await assert.rejects(readBoundedBlogJson(new Request(url,{method:"POST",body:new Uint8Array([255])})), BlogContentError);
  await assert.rejects(readBoundedBlogJson(new Request(url,{method:"POST",body:"{"})), SyntaxError);
  const response = await readBoundedBlogJson(new Request(url,{method:"POST",body:JSON.stringify(examples[0])}));
  assert.equal(parseBlogImport(response).sourceId, examples[0].sourceId);
});

test("release JSON exposes only explicitly published, uniquely identified articles", async () => {
  const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const [entries, categories] = await Promise.all([
    readJson("../content/blog/articles.json"), readJson("../content/blog/categories.json"),
  ]);
  const categorySlugs = new Set(categories.map(({ slug }) => slug));
  assert.equal(categorySlugs.size, categories.length);
  const slugs = new Set();
  const sources = new Set();
  for (const { slug, status, publishedAt, article, images = [] } of entries) {
    const parsed = parseBlogImport(article);
    assert.equal(status, "published", "Keep unpublished content in the local editorial branch");
    assert.ok(Number.isFinite(Date.parse(publishedAt)));
    assert.ok(categorySlugs.has(parsed.categorySlug));
    assert.ok(!slugs.has(slug) && !sources.has(parsed.sourceId));
    slugs.add(slug);
    sources.add(parsed.sourceId);
    for (const image of images) await readFile(new URL("../public" + image.path, import.meta.url));
  }
});
