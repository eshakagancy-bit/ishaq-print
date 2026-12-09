import { searchBlogSuggestions } from "../../../../lib/blog-public";
import { blogSuggestionQuery } from "../../../../lib/blog-public-query";
import { blogNoStore } from "../../../../lib/blog-public-cache-policy";

export const dynamic = "force-dynamic";

const headers = { ...blogNoStore, "X-Robots-Tag": "noindex, follow" };

export async function GET(request: Request) {
  const queries = new URL(request.url).searchParams.getAll("q");
  const query = queries.length === 1 ? blogSuggestionQuery(queries[0]) : null;
  if (!query) return Response.json({ error: "عبارة البحث غير صالحة" }, { status: 400, headers });
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(2000)]);
    return Response.json(await searchBlogSuggestions(query, signal), { headers });
  } catch {
    return Response.json({ error: "تعذّر البحث في المقالات" }, { status: 503, headers });
  }
}
