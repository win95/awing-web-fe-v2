import sanitizeHtml from "sanitize-html";

/**
 * Whitelist configuration for CMS rich text content and safe iframes
 */
const ALLOWED_IFRAME_HOSTS = [
  "www.youtube.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "maps.google.com",
];

export const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "p",
    "a",
    "ul",
    "ol",
    "nl",
    "li",
    "b",
    "i",
    "strong",
    "em",
    "strike",
    "code",
    "hr",
    "br",
    "div",
    "table",
    "thead",
    "caption",
    "tbody",
    "tr",
    "th",
    "td",
    "pre",
    "iframe",
    "img",
    "figure",
    "figcaption",
    "span",
    "sub",
    "sup",
  ],
  allowedAttributes: {
    a: ["href", "name", "target", "rel", "title"],
    img: ["src", "srcset", "alt", "title", "width", "height", "loading"],
    iframe: ["src", "width", "height", "frameborder", "allow", "allowfullscreen", "title"],
    "*": ["class", "id", "data-*"],
  },
  selfClosing: ["img", "br", "hr", "area", "base", "basefont", "input", "link", "meta"],
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: {
    iframe: ["https"],
  },
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
  },
  exclusiveFilter: (frame) => {
    if (frame.tag === "iframe") {
      const src = frame.attribs.src || "";
      try {
        const url = new URL(src);
        if (!ALLOWED_IFRAME_HOSTS.includes(url.hostname)) {
          return true; // Exclude disallowed iframe host
        }
      } catch {
        return true; // Exclude invalid url
      }
    }
    return false;
  },
};

/**
 * Sanitize untrusted CMS HTML safely
 */
export function sanitizeCmsHtml(dirtyHtml?: string | null): string {
  if (!dirtyHtml) return "";
  return sanitizeHtml(dirtyHtml, SANITIZE_OPTIONS);
}
