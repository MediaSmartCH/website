/**
 * Walks the New Year page through its states: counting down, new year, the Swiss
 * stream over, all of them over and the thank-you video in their place. It has to
 * change by itself, on days when nobody will be deploying.
 */

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LiveCountdown from "@features/home/components/live-countdown";
import {
  LAST_END_MS,
  LIVE_END_MS,
  LIVES,
  NEW_YEAR_MS,
  SUBSCRIBE_URL,
  SWISS_LIVE,
  THANKS_FILM,
  THANKS_FILM_URL,
  watchUrl,
} from "@features/live-2027/lib/lives";
import Live2027Page from "@features/live-2027/live-2027-page";

import type { AppLanguage } from "@shared/config/languages";
import * as enMessages from "@shared/i18n/en";
import * as frMessages from "@shared/i18n/fr";
import { registerLocale } from "@shared/i18n/registry";

import { setLanguage } from "@store/slices/common/languageSlice";
import { store } from "@store/store";

// Not what is tested here, and by far the heaviest thing on the page.
vi.mock("@features/contact/components/deferred-contact", () => ({ default: () => null }));

registerLocale("fr", frMessages as never);
registerLocale("en", enMessages as never);

const HOUR_MS = 60 * 60 * 1000;
const MESSAGES = { fr: frMessages.home, en: enMessages.home };

/** The words under the tiles: in French zero is singular, in English it is not. */
const TILE_WORDS = {
  fr: {
    ones: ["jour", "heure", "minute", "seconde"],
    zeros: ["jour", "heure", "minute", "secondes"],
  },
  en: {
    ones: ["day", "hour", "minute", "second"],
    zeros: ["days", "hours", "minutes", "seconds"],
  },
};

/** A translation as an accessible name reads: no markup, its non-breaking spaces kept. */
const unmarked = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";

/** The same for the other queries, which read a non-breaking space as a plain one. */
const plain = (html: string) => unmarked(html).replace(/\s+/g, " ");

function show(node: React.ReactNode, language: AppLanguage, now: number) {
  vi.setSystemTime(now);
  store.dispatch(setLanguage(language));
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[`/${language}`]}>
        <Routes>
          <Route path="/:lang/*" element={node} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
}

const tileWords = (container: HTMLElement) =>
  [...container.querySelectorAll(".launch-countdown-label")].map((label) => label.textContent);

const youtubeLinks = () =>
  screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href") ?? "")
    .filter((href) => href.startsWith("https://www.youtube.com/"));

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no layout, hence no scrolling.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each(["fr", "en"] as const)("the 2027 countdown page in %s", (language) => {
  const text = MESSAGES[language];

  it("opens on the countdown and links to all ten streams", () => {
    show(<Live2027Page />, language, NEW_YEAR_MS - 3 * 24 * HOUR_MS);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      plain(text.livePageTitle)
    );
    expect(screen.getByRole("timer")).toBeInTheDocument();

    const table = within(screen.getByRole("table"));
    for (const live of LIVES) {
      const place = text.livePagePlaces[live.key as keyof typeof text.livePagePlaces];
      const row = within(table.getByRole("rowheader", { name: `${place} ${live.gmt}` }).closest("tr")!);

      expect(row.getByRole("link")).toHaveAttribute("href", watchUrl(live.videoId));
      expect(row.getByRole("link")).toHaveAccessibleName(
        `${text.livePageWatch} ${place} ${text.liveNewTab}`
      );
    }
  });

  it("agrees the words under the tiles with their numbers", () => {
    // One day, one hour, one minute and one second to go.
    const { container } = show(
      <Live2027Page />,
      language,
      NEW_YEAR_MS - (25 * HOUR_MS + 61 * 1000)
    );
    expect(tileWords(container)).toEqual(TILE_WORDS[language].ones);

    vi.setSystemTime(NEW_YEAR_MS - 3000);
    act(() => void vi.advanceTimersByTime(1100));
    expect(tileWords(container)).toEqual(TILE_WORDS[language].zeros);
  });

  it("turns to the new year at midnight without a reload", () => {
    show(<Live2027Page />, language, NEW_YEAR_MS - 1000);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      plain(text.livePageTitle)
    );

    act(() => void vi.advanceTimersByTime(1100));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      plain(text.liveTitleAfter)
    );
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  it("closes the Swiss stream alone, and keeps the list for the five still running", () => {
    show(<Live2027Page />, language, LIVE_END_MS - 1000);
    expect(youtubeLinks()).toHaveLength(7);

    act(() => void vi.advanceTimersByTime(1100));

    expect(screen.getByText(plain(text.liveDescriptionEnded))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(youtubeLinks()).toEqual(LIVES.slice(-5).map((live) => watchUrl(live.videoId)));
    expect(screen.getAllByText(text.livePageOver)).toHaveLength(5);
  });

  it("swaps the list for the thank-you video once the last stream is over", () => {
    show(<Live2027Page />, language, LAST_END_MS - 1000);
    expect(youtubeLinks()).toHaveLength(1);
    expect(screen.queryByText(plain(text.liveFilmDescription))).not.toBeInTheDocument();

    act(() => void vi.advanceTimersByTime(1100));

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByText(plain(text.liveDescriptionEnded))).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // Nobody was on the button: the focus is not to be moved either.
    expect(document.body).toHaveFocus();

    const film = within(screen.getByRole("region", { name: unmarked(text.liveFilmTitle) }));
    expect(film.getByText(plain(text.liveFilmNext))).toBeInTheDocument();
    expect(
      film.getByRole("link", { name: `${text.liveFilmSubscribe} ${text.liveNewTab}` })
    ).toHaveAttribute("href", SUBSCRIBE_URL);
    expect(
      film.getByRole("link", { name: `${text.liveFilmOpen} ${text.liveNewTab}` })
    ).toHaveAttribute("href", THANKS_FILM_URL);
  });

  it("plays the thank-you video on the page, asking YouTube for nothing before", () => {
    const { container } = show(<Live2027Page />, language, LAST_END_MS);
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).not.toContain("//");

    const play = screen.getByRole("button", { name: text.liveFilmPlay });
    expect(play).toHaveAccessibleDescription(text.livePrivacy);
    fireEvent.click(play);

    const player = container.querySelector("iframe");
    expect(player?.getAttribute("src")).toContain(
      `https://www.youtube-nocookie.com/embed/${THANKS_FILM.videoId}`
    );
    // The button has gone: the keyboard goes on from the player, not from the top.
    expect(player).toHaveFocus();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("takes the button away from someone who had closed the player, not the focus", () => {
    show(<Live2027Page />, language, LIVE_END_MS - 1000);
    fireEvent.click(screen.getByRole("button", { name: text.livePlay }));
    fireEvent.click(screen.getByRole("button", { name: text.liveClose }));
    screen.getByRole("button", { name: text.livePlay }).focus();

    act(() => void vi.advanceTimersByTime(1100));

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(plain(text.liveDescriptionEnded))).toHaveFocus();
  });

  it("leaves an open player in place at the end, until it is closed", () => {
    const { container } = show(<Live2027Page />, language, LIVE_END_MS - 1000);
    fireEvent.click(screen.getByRole("button", { name: text.livePlay }));

    act(() => void vi.advanceTimersByTime(1100));

    expect(container.querySelector("iframe")).not.toBeNull();
    const close = screen.getByRole("button", { name: text.liveClose });
    close.focus();
    fireEvent.click(close);

    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(plain(text.liveDescriptionEnded))).toHaveFocus();
  });
});

describe("a stream that has stopped", () => {
  it("loses its link and says so, while the later ones keep theirs", () => {
    // Half past noon in Switzerland: Sydney stopped at 10 am, Tokyo at noon.
    show(<Live2027Page />, "fr", NEW_YEAR_MS + 12.5 * HOUR_MS);

    const table = within(screen.getByRole("table"));
    expect(table.getAllByText(MESSAGES.fr.livePageOver)).toHaveLength(2);
    expect(table.getAllByRole("link")).toHaveLength(8);
    expect(table.getAllByText(MESSAGES.fr.livePageAlready)).toHaveLength(8);
  });

  it("is not there yet at midnight in Switzerland: all ten are still running", () => {
    show(<Live2027Page />, "fr", NEW_YEAR_MS);

    const table = within(screen.getByRole("table"));
    expect(table.queryByText(MESSAGES.fr.livePageOver)).not.toBeInTheDocument();
    expect(table.getAllByRole("link")).toHaveLength(10);
    expect(table.getAllByText(MESSAGES.fr.livePageAlready)).toHaveLength(5);
  });
});

describe("the player", () => {
  it("asks nothing of YouTube until it is opened", () => {
    const { container } = show(<Live2027Page />, "fr", NEW_YEAR_MS - HOUR_MS);
    expect(container.querySelector("iframe, img")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: MESSAGES.fr.livePlay }));

    expect(container.querySelector("iframe")?.getAttribute("src")).toContain(
      `https://www.youtube-nocookie.com/embed/${SWISS_LIVE.videoId}`
    );
  });
});

describe("the live section of the homepage", () => {
  it.each(["fr", "en"] as const)("leads to the page in %s", (language) => {
    show(<LiveCountdown />, language, NEW_YEAR_MS - HOUR_MS);

    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: MESSAGES[language].livePageLink })
    ).toHaveAttribute("href", `/${language}/compte-a-rebours-2027`);
    expect(youtubeLinks()).toEqual([watchUrl(SWISS_LIVE.videoId)]);
  });

  it("goes away once the Swiss stream is over", () => {
    const { container } = show(<LiveCountdown />, "fr", LIVE_END_MS);
    expect(container).toBeEmptyDOMElement();
  });

  it("stays under the cursor of someone who has used the player", () => {
    show(<LiveCountdown />, "fr", LIVE_END_MS - 1000);
    fireEvent.click(screen.getByRole("button", { name: MESSAGES.fr.livePlay }));
    fireEvent.click(screen.getByRole("button", { name: MESSAGES.fr.liveClose }));
    screen.getByRole("button", { name: MESSAGES.fr.livePlay }).focus();

    act(() => void vi.advanceTimersByTime(1100));

    expect(screen.getByRole("button", { name: MESSAGES.fr.livePlay })).toHaveFocus();
  });
});
