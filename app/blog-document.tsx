import { Fragment, type CSSProperties, type ReactNode } from "react";
import Image from "./storefront-image";
import { type BlogBody, type BlogNode, safeBlogLink } from "../lib/blog-content";

export type BlogDocumentImage = { url: string; alt: string; variants: string; width?: number; height?: number; isStatic?: boolean };

export function BlogContentImage({ asset, alt, sizes = "(max-width: 760px) 90vw, 740px", priority = false }: {
  asset: BlogDocumentImage | undefined; alt: string; sizes?: string; priority?: boolean;
}) {
  if (!asset) return <p className="blog-document-image-missing">الصورة غير متاحة</p>;
  if (asset.isStatic && asset.width && asset.height) {
    return <Image src={asset.url} alt={alt || asset.alt} width={asset.width} height={asset.height}
      sizes={sizes} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />;
  }
  /* Protected media must be delivered directly so the session and no-store rules apply. */
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset.url} alt={alt || asset.alt} decoding="async" srcSet={asset.variants || undefined}
    width={asset.width} height={asset.height} sizes={asset.variants ? sizes : undefined}
    loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />;
}

export function blogHeadingEntries(body: BlogBody) {
  const headings = new Map<BlogNode, { id: string; label: string; level: number }>();
  const used = new Set<string>();
  function visit(node: BlogNode) {
    if (node.type === "heading") {
      const label = node.content?.map((item) => item.type === "hardBreak" ? " " : item.text ?? "").join("").trim();
      if (label) {
        const normalized = label.normalize("NFKC").toLowerCase().replace(/\p{M}+/gu, "")
          .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
        const base = "heading-" + (Array.from(normalized).slice(0, 72).join("") || "section");
        let id = base;
        for (let suffix = 2; used.has(id); suffix += 1) id = `${base}-${suffix}`;
        used.add(id);
        headings.set(node, { id, label, level: Number(node.attrs?.level) });
      }
    }
    node.content?.forEach(visit);
  }
  visit(body.doc);
  return headings;
}

export default function BlogDocument({ body, images, headings = blogHeadingEntries(body) }: {
  body: BlogBody; images: ReadonlyMap<string, BlogDocumentImage>; headings?: ReturnType<typeof blogHeadingEntries>;
}) {
  function render(node: BlogNode): ReactNode {
    const children = node.content?.map((child, index) => <Fragment key={index}>{render(child)}</Fragment>);
    const attributes = {
      dir: typeof node.attrs?.dir === "string" ? node.attrs.dir : undefined,
      style: node.attrs?.textAlign ? { textAlign: node.attrs.textAlign } as CSSProperties : undefined,
    };
    switch (node.type) {
      case "doc": return children;
      case "paragraph": return <p {...attributes}>{children}</p>;
      case "heading": {
        const Heading = node.attrs?.level === 2 ? "h2" : node.attrs?.level === 3 ? "h3" : "h4";
        const anchor = headings.get(node);
        return <Heading {...attributes} id={anchor?.id} tabIndex={anchor ? -1 : undefined}>{children}</Heading>;
      }
      case "text":
      case "hardBreak": {
        let result: ReactNode = node.type === "text" ? node.text : <br />;
        for (const mark of node.marks ?? []) {
          if (mark.type === "bold") result = <strong>{result}</strong>;
          if (mark.type === "italic") result = <em>{result}</em>;
          if (mark.type === "underline") result = <u>{result}</u>;
          if (mark.type === "strike") result = <s>{result}</s>;
          if (mark.type === "link" && safeBlogLink(mark.attrs?.href)) result = <a href={mark.attrs.href}>{result}</a>;
        }
        return result;
      }
      case "blockquote": return <blockquote>{children}</blockquote>;
      case "bulletList": return <ul>{children}</ul>;
      case "orderedList": return <ol start={typeof node.attrs?.start === "number" ? node.attrs.start : undefined}>{children}</ol>;
      case "listItem": return <li>{children}</li>;
      case "table": return <div className="blog-document-table" tabIndex={0} role="region" aria-label="جدول المقال"><table><tbody>{children}</tbody></table></div>;
      case "tableRow": return <tr>{children}</tr>;
      case "tableHeader":
      case "tableCell": {
        const Cell = node.type === "tableHeader" ? "th" : "td";
        return <Cell style={node.attrs?.align ? { textAlign: node.attrs.align } as CSSProperties : undefined}>{children}</Cell>;
      }
      case "image": return <figure><BlogContentImage asset={images.get(String(node.attrs?.assetId))} alt={String(node.attrs?.alt ?? "")} /></figure>;
      default: return null;
    }
  }

  return <div className="blog-document">{render(body.doc)}</div>;
}
