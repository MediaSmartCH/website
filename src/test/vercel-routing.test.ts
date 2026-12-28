/**
 * Guards the Vercel routing table against the soft-404 regression.
 *
 * `vercel.json` used to end with `/fr/(.*)` and `/en/(.*)` rewrites onto the
 * homepage shell, so every unknown URL answered 200 with the homepage title and
 * a canonical pointing at the homepage — a soft 404. Removing them means the
 * table is now exhaustive: any client route without its own rewrite falls
 * through to `dist/404.html`. These tests make that contract explicit, because
 * the failure mode is silent in development (the dev server resolves routes
 * itself) and only shows up in production.
 */

import { describe, expect, it } from "vitest";

import seoData from "@shared/seo/route-seo-data.json";
import vercelConfig from "../../vercel.json";

const LANGUAGES = ["fr", "en"] as const;

const sources = vercelConfig.rewrites.map((rewrite) => rewrite.source);

const destinationFor = (source: string) =>
  vercelConfig.rewrites.find((rewrite) => rewrite.source === source)?.destination;

describe("vercel rewrites", () => {
  it("has no catch-all falling back to a language shell", () => {
    const catchAll = vercelConfig.rewrites.filter((rewrite) =>
      rewrite.source.includes("(.*)")
    );

    expect(catchAll).toEqual([]);
  });

  it.each(LANGUAGES)("serves every prerendered route of %s", (language) => {
    for (const pathname of Object.keys(seoData.routeKeyByPath)) {
      const source = pathname === "/" ? `/${language}` : `/${language}${pathname}`;
      const slug = pathname === "/" ? "" : `-${pathname.slice(1).replace(/\//g, "-")}`;

      expect(sources).toContain(source);
      expect(destinationFor(source)).toBe(
        `/generated-pages/${language}${slug}.html`
      );
    }
  });

  it.each(LANGUAGES)("still serves the booking page of %s", (language) => {
    // No prerendered page of its own: it rode on the catch-all and would 404
    // without this entry.
    expect(destinationFor(`/${language}/booking/manage`)).toBe(
      `/generated-pages/${language}.html`
    );
  });
});

describe("trailing slashes", () => {
  it("redirects /path/ to /path instead of letting it 404", () => {
    // Search Console reported /fr/, /en/ and their www variants as hard 404s:
    // a trailing slash matches no rewrite, so the request fell through to the
    // 404 page. `trailingSlash: false` makes Vercel answer a 301 to the
    // slashless URL, which is also the one the sitemap and the canonicals use.
    expect(vercelConfig.trailingSlash).toBe(false);
  });
});

describe("live shortcut", () => {
  it("sends /live to the page of the ten countdown streams, in the visitor's language", () => {
    // The page rather than one video: ten streams run at once, and it opens on
    // the Swiss one. Visitors whose first language is not French get the English
    // page. Order matters: Vercel applies the first redirect that matches.
    // Temporary on purpose: browsers cache a permanent redirect for good, and
    // this address stops making sense once the 2027 countdown is over.
    expect(
      vercelConfig.redirects.filter((redirect) => redirect.source === "/live")
    ).toEqual([
      {
        source: "/live",
        has: [{ type: "header", key: "accept-language", value: "[Ff][Rr].*" }],
        destination: "/fr/compte-a-rebours-2027",
        permanent: false,
      },
      {
        source: "/live",
        destination: "/en/compte-a-rebours-2027",
        permanent: false,
      },
    ]);
  });

  it.each(LANGUAGES)("points at a page that exists in %s", (language) => {
    expect(destinationFor(`/${language}/compte-a-rebours-2027`)).toBe(
      `/generated-pages/${language}-compte-a-rebours-2027.html`
    );
  });
});

describe("404 route data", () => {
  it.each(LANGUAGES)("keeps the %s not-found page out of the index", (language) => {
    const seo = seoData.routeSeoByLanguage[language]["not-found"];

    expect(seo.robots.startsWith("noindex")).toBe(true);
  });

  it("maps /404 to the not-found key", () => {
    expect(seoData.routeKeyByPath["/404"]).toBe("not-found");
  });
});
