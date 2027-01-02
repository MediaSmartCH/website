/**
 * /compte-a-rebours-2027 — page temporaire, faite pour être trouvée dans Google.
 *
 * En haut, la section du direct de l'accueil (LiveCountdown, prop `page`) : les
 * mêmes tuiles, le même lecteur chargé au clic. Dessous, les dix lives avec
 * l'heure suisse de leur minuit. Le 1er janvier à 20 h, le direct suisse laisse
 * son texte de fin ; la liste reste tant qu'un autre live tourne, donc jusqu'au
 * 2 janvier à 5 h. La vidéo de remerciements et l'abonnement à la chaîne prennent
 * alors sa place : mediasmart.ch/live, écrit sous toutes les vidéos, mène ici.
 *
 * La même adresse sert aux deux langues, comme pour toutes les pages du site :
 * routeKeyByPath, les hreflang et le sélecteur de langue ne changent que le
 * préfixe.
 *
 * Ce qu'il faut supprimer ensuite est listé en tête de
 * features/home/components/live-countdown.tsx.
 */

import React from "react";
import { ExternalLink } from "lucide-react";

import Contact from "@features/contact/components/deferred-contact";
import LiveCountdown, { useNow } from "@features/home/components/live-countdown";
import ThanksFilm from "@features/live-2027/components/thanks-film";
import {
  LAST_END_MS,
  LIVES,
  liveState,
  NEW_YEAR_MS,
  swissTime,
  watchUrl,
} from "@features/live-2027/lib/lives";

import { useAppSelector } from "@shared/hooks/store-hooks";
import { useTranslations } from "@shared/i18n/translator";

const HEAD_CELL =
  "text-muted pb-[10px] text-left align-bottom font-poppins text-[12px] font-medium md:text-[13px]";
const DETAIL = "text-muted block font-poppins text-[12px] font-light md:text-[13px]";

/** Un live par ligne, dans l'ordre où minuit sonne. */
function LivesTable() {
  const language = useAppSelector((state) => state.language.currentLanguage);
  const t = useTranslations(language);
  // Au pré-rendu, l'heure de la compilation suffit : aucune ligne n'affiche l'heure courante.
  const now = useNow(LAST_END_MS) ?? Date.now();

  if (now >= LAST_END_MS) return null;

  return (
    <section
      aria-labelledby="live-2027-zones"
      className="live-strip w-full homepage-container px-[25px] md:px-[40px] lg:px-[50px] xl:px-[60px] 2xl:px-[70px] pt-[10px] pb-[40px] mx-auto"
    >
      <h2
        id="live-2027-zones"
        className="text-heading text-balance text-center font-redDisplay text-[24px] font-bold leading-[1.2] md:text-[30px] lg:text-[34px]"
      >
        {t.text("home.livePageListTitle")}
      </h2>
      <p className="text-body text-pretty mx-auto mt-[10px] max-w-[620px] text-center font-poppins text-[13px] font-light leading-relaxed md:text-[14px] xl:text-[15px]">
        {t.text("home.livePageListDescription")}
      </p>

      <table className="mx-auto mt-[24px] w-full max-w-[820px] border-collapse md:mt-[32px]">
        <thead>
          <tr>
            <th scope="col" className={HEAD_CELL}>
              {t.text("home.livePageColumnPlace")}
            </th>
            <th scope="col" className={HEAD_CELL}>
              {t.text("home.livePageColumnMidnight")}
            </th>
            <th scope="col" className={HEAD_CELL}>
              <span className="sr-only">{t.text("home.livePageColumnLink")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {LIVES.map((live) => {
            const state = liveState(live, now);
            const place = t.text(`home.livePagePlaces.${live.key}`);

            return (
              <tr key={live.key} className="border-t border-[#5f75f5]/20">
                <th scope="row" className="py-[12px] pr-[12px] text-left">
                  <span className="text-heading block font-redDisplay text-[16px] font-bold md:text-[18px]">
                    {place}
                  </span>{" "}
                  <span className={DETAIL}>{live.gmt}</span>
                </th>
                <td className="py-[12px] pr-[12px]">
                  <span className="text-heading block font-redDisplay text-[16px] font-bold tabular-nums md:text-[18px]">
                    {swissTime(live.midnightMs)}
                  </span>{" "}
                  <span className={DETAIL}>
                    {t.text(
                      state === "newYear"
                        ? "home.livePageAlready"
                        : live.midnightMs < NEW_YEAR_MS
                          ? "home.livePageEve"
                          : "home.livePageNewYearDay"
                    )}
                  </span>
                </td>
                <td className="py-[12px] text-right">
                  {state === "over" ? (
                    <span className="text-muted inline-flex min-h-[44px] items-center font-poppins text-[13px]">
                      {t.text("home.livePageOver")}
                    </span>
                  ) : (
                    <a
                      href={watchUrl(live.videoId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap font-poppins text-[13px] underline-offset-2 hover:underline md:text-[14px]"
                    >
                      {t.text("home.livePageWatch")}{" "}
                      <span className="sr-only">
                        {place} {t.text("home.liveNewTab")}
                      </span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="text-muted text-pretty mx-auto mt-[20px] max-w-[820px] font-poppins text-[12px] font-light leading-relaxed md:text-[13px]">
        {t.text("home.livePageZoneNote")}
      </p>
    </section>
  );
}

export default function Live2027Page() {
  return (
    <>
      <LiveCountdown page />
      <LivesTable />
      <ThanksFilm />
      <Contact />
    </>
  );
}
