import sanitizeHtml from "sanitize-html";

export function sanitizeRichText(value: string): string {
  return sanitizeHtml(value, {
    allowedTags: ["p", "br", "span", "h1", "h2", "h3", "h4", "h5", "h6",
      "strong", "b", "em", "i", "u", "s", "ol", "ul", "li", "blockquote",
      "pre", "code", "a", "table", "thead", "tbody", "tr", "th", "td", "hr", "sup", "sub"],
    allowedAttributes: { a: ["href", "title"], "*": ["style"] },
    allowedStyles: { "*": { "text-align": [/^(left|right|center|justify)$/], "text-decoration": [/^(underline|line-through)$/] } },
    allowedSchemes: ["https", "http", "mailto"],
    allowProtocolRelative: false,
  }).trim();
}

export function plainText(value: string): string {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;/gi, " ").trim();
}

