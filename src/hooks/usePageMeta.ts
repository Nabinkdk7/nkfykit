import { useEffect } from "react";
import { useLocation } from "react-router-dom";

type PageMeta = {
  title: string;
  description?: string;
  path?: string;
  jsonLd?: Record<string, unknown>;
};

const DEFAULT_TITLE = "NKfyKit — All Your Image & Document Tools";
const DEFAULT_DESCRIPTION =
  "NKfyKit is a premium all-in-one image and document toolkit. Convert, compress, resize, edit, and enhance files privately in your browser.";

function ensureMeta(selector: string, attribute: "name" | "property") {
  let element = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, selector.replace(/^meta\[(?:name|property)="|"\]$/g, ""));
    document.head.appendChild(element);
  }
  return element;
}

export function usePageMeta({ title, description, path, jsonLd }: PageMeta) {
  const location = useLocation();
  useEffect(() => {
    document.title = title;

    const descriptionElement = ensureMeta('meta[name="description"]', "name");
    descriptionElement.content = description ?? DEFAULT_DESCRIPTION;

    const canonical =
      (document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null) ??
      (() => {
        const link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
        return link;
      })();
    const configuredBase = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(
      /\/$/,
      "",
    );
    const base = configuredBase || window.location.origin;
    canonical.href = `${base}${path ?? location.pathname}`;

    const ogTitle = ensureMeta('meta[property="og:title"]', "property");
    ogTitle.content = title;

    const ogDescription = ensureMeta('meta[property="og:description"]', "property");
    ogDescription.content = description ?? DEFAULT_DESCRIPTION;

    const twitterTitle = ensureMeta('meta[name="twitter:title"]', "name");
    twitterTitle.content = title;

    const twitterDescription = ensureMeta(
      'meta[name="twitter:description"]',
      "name",
    );
    twitterDescription.content = description ?? DEFAULT_DESCRIPTION;

    document.getElementById("nkfykit-jsonld")?.remove();
    if (jsonLd) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = "nkfykit-jsonld";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title, description, path, jsonLd, location.pathname]);
}

export { DEFAULT_TITLE, DEFAULT_DESCRIPTION };
