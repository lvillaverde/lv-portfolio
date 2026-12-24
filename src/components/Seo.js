import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import seo from "../data/seo.json";

// Head tags this component owns. public/index.html ships the home page values
// (marked with data-seo) and scripts/prerender.js bakes the per-route values
// into each static page, so crawlers that don't run JS still get them.
const setTag = (key, tagName, attrs) => {
    let el = document.head.querySelector(`[data-seo="${key}"]`);
    if (!el) {
        el = document.createElement(tagName);
        el.setAttribute("data-seo", key);
        document.head.appendChild(el);
    }
    Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value));
};

export default function Seo() {
    const { pathname } = useLocation();

    useEffect(() => {
        const path = pathname.replace(/\/+$/, "") || "/";
        const page = seo.pages.find((p) => p.path === path) || seo.pages[0];
        const url = seo.siteUrl + (page.path === "/" ? "/" : page.path);

        document.title = page.title;
        setTag("description", "meta", { name: "description", content: page.description });
        setTag("canonical", "link", { rel: "canonical", href: url });
        setTag("og:title", "meta", { property: "og:title", content: page.title });
        setTag("og:description", "meta", { property: "og:description", content: page.description });
        setTag("og:url", "meta", { property: "og:url", content: url });
    }, [pathname]);

    return null;
}
