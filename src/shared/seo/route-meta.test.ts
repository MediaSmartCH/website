/**
 * Guards the claims the structured data makes.
 *
 * Every one of them is checkable against something the site already says out
 * loud — the address on the legal-notice page, the cantons in the FAQ, the
 * profiles in the footer. Structured data that drifts from the visible page is
 * not a cosmetic problem: it is what search engines take manual action over.
 */

import { describe, expect, it } from "vitest";

import { LIVE_END_MS, LIVE_PAGE_PATH, SWISS_LIVE } from "@features/live-2027/lib/lives";

import { AREAS_SERVED, OFFICE_ADDRESS, SOCIAL_LINKS } from "@shared/constants/contact";
import { registerLocale } from "@shared/i18n/registry";
import * as frMessages from "@shared/i18n/fr";
import { resolveRouteSeo } from "@shared/seo/route-meta";

registerLocale("fr", frMessages as never);

const graphOf = (pathname: string) => {
  const { structuredData } = resolveRouteSeo(pathname, "fr");
  return (structuredData?.["@graph"] ?? []) as Record<string, never>[];
};

const nodeOf = (pathname: string, type: string) =>
  graphOf(pathname).find((node) => node["@type"] === type);

describe("organization node", () => {
  const organization = nodeOf("/fr", "Organization") as Record<string, never>;

  it("carries the address the legal notice publishes", () => {
    expect(organization.address).toMatchObject({
      streetAddress: OFFICE_ADDRESS.street,
      postalCode: OFFICE_ADDRESS.postalCode,
      addressRegion: OFFICE_ADDRESS.region,
    });
  });

  it("names the country and every canton the FAQ names", () => {
    const names = (organization.areaServed as unknown as { name: string }[]).map(
      (area) => area.name
    );

    expect(names).toEqual([AREAS_SERVED.country, ...AREAS_SERVED.cantons]);
  });

  it("links only to profiles the footer already links to", () => {
    expect(organization.sameAs).toEqual(Object.values(SOCIAL_LINKS));
  });
});

describe("faq node", () => {
  it("quotes the questions the homepage actually renders", () => {
    const faq = nodeOf("/fr", "FAQPage") as Record<string, never>;
    const questions = (faq.mainEntity as unknown as { name: string }[]).map(
      (entry) => entry.name
    );

    expect(questions).toHaveLength(7);
    expect(questions[0]).toBe(frMessages.it.itFaq1.faqQuestion);
  });

  it("quotes the regional page's own questions, not the homepage's", () => {
    const faq = nodeOf("/fr/web-agency-switzerland", "FAQPage") as Record<string, never>;
    const questions = (faq.mainEntity as unknown as { name: string }[]).map(
      (entry) => entry.name
    );

    expect(questions).toEqual(
      frMessages.agency.romandieFaq.map((entry) => entry.faqQuestion)
    );
    // The lead-time question lived here and on the homepage word for word; one
    // FAQ answering a question is the point of having one.
    expect(questions).not.toContain(frMessages.it.itFaq4.faqQuestion);
  });

  it("is absent from pages with no FAQ", () => {
    expect(nodeOf("/fr/terms", "FAQPage")).toBeUndefined();
    expect(nodeOf("/fr/projects", "FAQPage")).toBeUndefined();
  });
});

// Temporary, goes with the New Year page: see the list at the top of
// features/home/components/live-countdown.tsx.
describe("live video node", () => {
  it.each(["fr", "en"] as const)("announces the Swiss stream as a live broadcast in %s", (language) => {
    const { structuredData } = resolveRouteSeo(`/${language}${LIVE_PAGE_PATH}`, language);
    const graph = structuredData?.["@graph"] as Record<string, unknown>[];
    const video = graph.find((node) => node["@type"] === "VideoObject");

    // name, thumbnailUrl and uploadDate are the three Google requires; the
    // three of the BroadcastEvent are what makes it a live one.
    expect(video).toMatchObject({
      name: expect.stringContaining("2027"),
      thumbnailUrl: expect.arrayContaining([expect.stringContaining(SWISS_LIVE.videoId)]),
      uploadDate: SWISS_LIVE.publishedDate,
      embedUrl: expect.stringContaining(SWISS_LIVE.videoId),
      publication: {
        "@type": "BroadcastEvent",
        isLiveBroadcast: true,
        startDate: SWISS_LIVE.startDate,
        endDate: SWISS_LIVE.endDate,
      },
    });
    expect(Date.parse(SWISS_LIVE.endDate)).toBe(LIVE_END_MS);
  });

  it("is on no other page, the homepage included", () => {
    expect(nodeOf("/fr", "VideoObject")).toBeUndefined();
    expect(nodeOf("/fr/projects", "VideoObject")).toBeUndefined();
  });
});

describe("non-indexable pages", () => {
  it("publish no structured data at all", () => {
    expect(resolveRouteSeo("/fr/404", "fr").structuredData).toBeNull();
  });
});
