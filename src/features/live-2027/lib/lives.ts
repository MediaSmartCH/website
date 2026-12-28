/**
 * Les dix lives du Nouvel An 2027.
 *
 * Module sans React : la section du direct, la page /compte-a-rebours-2027 et
 * les données structurées (shared/seo/route-meta.ts) lisent tous les mêmes
 * identifiants et les mêmes heures ici.
 *
 * Temporaire, comme tout src/features/live-2027/. Ce qu'il faut supprimer après
 * le 1er janvier est listé en tête de features/home/components/live-countdown.tsx.
 */

/** La page des dix lives, sans le préfixe de langue. */
export const LIVE_PAGE_PATH = "/compte-a-rebours-2027";

/** Minuit, heure suisse et française (UTC+1), le 1er janvier 2027. */
export const NEW_YEAR_MS = Date.UTC(2026, 11, 31, 23, 0, 0);
/** Fin du direct suisse : 1er janvier 2027, 20 h heure suisse. */
export const LIVE_END_MS = Date.UTC(2027, 0, 1, 19, 0, 0);

/** Le direct suisse, celui du lecteur. Les dates vont dans les données structurées. */
export const SWISS_LIVE = {
  videoId: "eN_d-M0wNxM",
  startDate: "2026-12-18T18:27:02+01:00",
  /** La mise en ligne publique (uploadDate), pas le début de la diffusion. */
  publishedDate: "2026-12-20T09:58:02+01:00",
  endDate: "2027-01-01T20:00:00+01:00",
};

export const watchUrl = (videoId: string): string =>
  `https://www.youtube.com/watch?v=${videoId}`;

export type Live = {
  /** Nom du lieu : home.livePagePlaces.<key>. */
  key: string;
  /** Décalage horaire du lieu le 31 décembre. */
  gmt: string;
  videoId: string;
  midnightMs: number;
  endMs: number;
};

/** Hors de Suisse, chaque live s'arrête deux heures après son minuit. */
const abroad = (key: string, gmt: string, midnightMs: number, videoId: string): Live => ({
  key,
  gmt,
  videoId,
  midnightMs,
  endMs: midnightMs + 2 * 60 * 60 * 1000,
});

/** Dans l'ordre où minuit sonne. */
export const LIVES: Live[] = [
  abroad("sydney", "GMT+11", Date.UTC(2026, 11, 31, 13), "kS4VSQf3Wmg"),
  abroad("tokyo", "GMT+9", Date.UTC(2026, 11, 31, 15), "Jdxoji1zAwY"),
  abroad("mumbai", "GMT+5:30", Date.UTC(2026, 11, 31, 18, 30), "ft4MpyqZRIo"),
  abroad("dubai", "GMT+4", Date.UTC(2026, 11, 31, 20), "3nc88oc-nUY"),
  {
    key: "switzerland",
    gmt: "GMT+1",
    videoId: SWISS_LIVE.videoId,
    midnightMs: NEW_YEAR_MS,
    endMs: LIVE_END_MS,
  },
  abroad("london", "GMT", Date.UTC(2027, 0, 1, 0), "jJYmmpdQKlQ"),
  abroad("rio", "GMT-3", Date.UTC(2027, 0, 1, 3), "yHW8uavabj4"),
  abroad("newYork", "GMT-5", Date.UTC(2027, 0, 1, 5), "FFVaaahOKgY"),
  abroad("mexico", "GMT-6", Date.UTC(2027, 0, 1, 6), "dqx6tg9J9X4"),
  abroad("losAngeles", "GMT-8", Date.UTC(2027, 0, 1, 8), "pLGA40LmLYQ"),
];

let swissClock: Intl.DateTimeFormat | undefined;

/** « 14:00 », à l'heure suisse, dans les deux langues. Le formateur n'est créé qu'au
 *  premier appel : route-meta.ts charge ce module sur toutes les pages du site. */
export function swissTime(ms: number): string {
  swissClock ??= new Intl.DateTimeFormat("fr-CH", {
    timeZone: "Europe/Zurich",
    hour: "2-digit",
    minute: "2-digit",
  });
  return swissClock.format(ms);
}

/** Où en est un live : avant son minuit, dans ses deux heures de fête, ou arrêté. */
export function liveState(live: Live, now: number): "before" | "newYear" | "over" {
  if (now >= live.endMs) return "over";
  return now >= live.midnightMs ? "newYear" : "before";
}
