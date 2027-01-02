/**
 * La vidéo de remerciements, sous le texte de fin de /compte-a-rebours-2027.
 *
 * Elle prend la place de la liste quand le dernier live s'arrête. Comme pour le
 * direct, rien n'est demandé à YouTube avant le clic : l'image d'ouverture est
 * sur le site. Le film est vertical (9:16), d'où un cadre à lui.
 */

import React from "react";
import { Bell, ExternalLink, Play } from "lucide-react";

import poster from "@assets/images/live/thanks-2027.webp";

import { useNow } from "@features/home/components/live-countdown";
import {
  LAST_END_MS,
  SUBSCRIBE_URL,
  THANKS_FILM,
  THANKS_FILM_URL,
} from "@features/live-2027/lib/lives";

import RichText from "@shared/components/rich-text";
import { useAppSelector } from "@shared/hooks/store-hooks";
import { useTranslations } from "@shared/i18n/translator";

const EMBED_URL = `https://www.youtube-nocookie.com/embed/${THANKS_FILM.videoId}?autoplay=1&rel=0&playsinline=1`;

/** Le lecteur remplace le bouton qui l'a ouvert : sans cela, le focus clavier se perdrait.
 *  Comme celui du direct, on l'amène dans l'écran s'il dépasse en bas. */
const focusPlayer = (player: HTMLIFrameElement | null) => {
  player?.focus({ preventScroll: true });
  player?.scrollIntoView({ block: "nearest", behavior: "instant" });
};

export default function ThanksFilm() {
  const language = useAppSelector((state) => state.language.currentLanguage);
  const t = useTranslations(language);
  // Au pré-rendu, l'heure de la compilation décide, comme pour la liste des lives.
  const now = useNow(LAST_END_MS) ?? Date.now();
  const [playing, setPlaying] = React.useState(false);

  if (now < LAST_END_MS) return null;

  return (
    <section
      aria-labelledby="live-2027-film"
      className="live-strip w-full homepage-container px-[25px] md:px-[40px] lg:px-[50px] xl:px-[60px] 2xl:px-[70px] pb-[50px] md:pb-[80px] mx-auto"
    >
      {/* Sur un téléphone : le titre, le film, puis le bouton. Dès 768 px, le film à gauche. */}
      <div className="mx-auto grid max-w-[820px] justify-items-center gap-y-[24px] text-center md:grid-cols-[300px_minmax(0,1fr)] md:justify-items-start md:gap-x-[48px] md:text-left lg:gap-x-[64px]">
        <div className="md:col-start-2 md:self-end">
          <RichText
            as="h2"
            id="live-2027-film"
            html={t.text("home.liveFilmTitle")}
            className="it-service-title text-heading text-balance font-redDisplay text-[24px] font-bold leading-[1.2] md:text-[30px] lg:text-[34px]"
          />
          <p className="text-body text-pretty mt-[10px] max-w-[440px] font-poppins text-[13px] font-light leading-relaxed md:text-[14px] xl:text-[15px]">
            {t.text("home.liveFilmDescription")}
          </p>
        </div>

        <div className="relative aspect-[9/16] w-full max-w-[300px] rounded-[15px] bg-[#14172d] md:col-start-1 md:row-span-2 md:row-start-1">
          {playing ? (
            <iframe
              ref={focusPlayer}
              src={EMBED_URL}
              title={t.text("home.liveFilmPlayerTitle")}
              allow="autoplay; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 h-full w-full rounded-[15px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-describedby="live-2027-film-privacy"
              className="group absolute inset-0 overflow-hidden rounded-[15px]"
            >
              <img
                src={poster}
                alt=""
                width={680}
                height={1209}
                decoding="async"
                className="h-full w-full object-cover"
              />
              {/* Sous le « 2027 » de l'image : en bas, on ne le voyait qu'en faisant défiler. */}
              <span className="absolute inset-x-0 top-[58%] flex justify-center">
                <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-[20px] font-poppins text-[14px] font-medium text-[#14172d] shadow-lg transition-transform group-hover:scale-105 motion-reduce:transition-none">
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                  {t.text("home.liveFilmPlay")}
                </span>
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col items-center md:col-start-2 md:items-start md:self-start">
          <a
            href={SUBSCRIBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="custom-btn flex min-h-[44px] items-center justify-center rounded-[5px] px-[22px] font-poppins text-[14px] font-medium text-white"
          >
            <span className="custom-btn-inner inline-flex items-center gap-2">
              <Bell size={16} aria-hidden="true" />
              {t.text("home.liveFilmSubscribe")}{" "}
              <span className="sr-only">{t.text("home.liveNewTab")}</span>
            </span>
          </a>
          <p className="text-body text-pretty mt-[14px] max-w-[440px] font-poppins text-[13px] font-light leading-relaxed md:text-[14px] xl:text-[15px]">
            {t.text("home.liveFilmNext")}
          </p>
          <a
            href={THANKS_FILM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent mt-[6px] inline-flex min-h-[44px] items-center gap-1.5 font-poppins text-[13px] underline-offset-2 hover:underline"
          >
            <ExternalLink size={14} aria-hidden="true" />
            {t.text("home.liveFilmOpen")}{" "}
            <span className="sr-only">{t.text("home.liveNewTab")}</span>
          </a>
          <p
            id="live-2027-film-privacy"
            className="text-muted font-poppins text-[12px] font-light"
          >
            {t.text("home.livePrivacy")}
          </p>
        </div>
      </div>
    </section>
  );
}
