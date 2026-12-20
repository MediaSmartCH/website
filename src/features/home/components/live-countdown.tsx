import React from "react";
import { ExternalLink, Play } from "lucide-react";

import { useAppSelector } from "@shared/hooks/store-hooks";
import { useTranslations } from "@shared/i18n/translator";

import poster1280 from "@assets/images/live/live-2027-1280.webp";
import poster768 from "@assets/images/live/live-2027-768.webp";

/* ============================================================================
 * COMPTE À REBOURS 2027 EN DIRECT — SECTION TEMPORAIRE
 * MediaSmart diffuse un compte à rebours du Nouvel An sur YouTube, du
 * 20 décembre 2026 au 1er janvier 2027 à midi. Cette section le met en avant
 * sur l'accueil et disparaît d'elle-même à la fin du direct : rien à retirer
 * le 1er janvier, mais le composant peut être supprimé ensuite (avec les clés
 * home.live* et les images de src/assets/images/live).
 *
 * Le lecteur YouTube n'est chargé qu'au clic (« façade ») : pas de requête
 * vers YouTube ni de cookie tant que le visiteur ne lance pas la vidéo, et
 * aucun coût sur le chargement de l'accueil. Le domaine youtube-nocookie.com
 * est autorisé dans la CSP (frame-src) et la Permissions-Policy de vercel.json.
 * ========================================================================== */

const VIDEO_ID = "eN_d-M0wNxM";
const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
const EMBED_URL = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0&playsinline=1`;

/** Minuit, heure de Paris (UTC+1), le 1er janvier 2027. */
const NEW_YEAR_MS = Date.UTC(2026, 11, 31, 23, 0, 0);
/** Fin du direct : 1er janvier 2027, midi heure de Paris. */
const LIVE_END_MS = Date.UTC(2027, 0, 1, 11, 0, 0);

type Remaining = { days: number; hours: number; minutes: number; seconds: number };

function remainingUntil(target: number, now: number): Remaining {
  // Arrondi au-dessus, comme l'écran du direct : la dernière seconde affiche 1, puis minuit.
  const total = Math.max(0, Math.ceil((target - now) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/** L'heure courante, rafraîchie à chaque changement de seconde ; null avant le montage
 *  (le HTML pré-rendu ne doit pas figer l'heure de la compilation). */
function useNow(): number | null {
  const [now, setNow] = React.useState<number | null>(null);

  React.useEffect(() => {
    let timer = 0;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      timer = window.setTimeout(tick, 1000 - (t % 1000) + 5);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return now;
}

const pad = (n: number) => String(n).padStart(2, "0");

const LiveCountdown: React.FC = () => {
  const languageReducer = useAppSelector((state) => state.language.currentLanguage);
  const t = useTranslations(languageReducer);

  const now = useNow();
  const [playing, setPlaying] = React.useState(false);

  // Au pré-rendu et au premier affichage, on se fie à l'horloge de la machine ;
  // ensuite à l'horloge qui avance, pour que la section s'efface d'elle-même à midi.
  const clock = now ?? Date.now();
  if (clock >= LIVE_END_MS) return null;

  const afterMidnight = clock >= NEW_YEAR_MS;
  const left = now === null ? null : remainingUntil(NEW_YEAR_MS, now);

  const units: Array<[string, string]> = left
    ? [
        [String(left.days), t.text("home.liveDays")],
        [pad(left.hours), t.text("home.liveHours")],
        [pad(left.minutes), t.text("home.liveMinutes")],
        [pad(left.seconds), t.text("home.liveSeconds")],
      ]
    : [
        ["–", t.text("home.liveDays")],
        ["––", t.text("home.liveHours")],
        ["––", t.text("home.liveMinutes")],
        ["––", t.text("home.liveSeconds")],
      ];

  return (
    <section
      id="live-2027"
      aria-labelledby="live-2027-title"
      className="w-full homepage-container px-[25px] md:px-[50px] lg:px-[50px] xl:px-[100px] 2xl:px-[160px] mx-auto pt-[10px] pb-[60px] lg:pb-[90px]"
    >
      <div className="live-card relative overflow-hidden rounded-[24px] lg:rounded-[32px] p-[22px] md:p-[34px] xl:p-[48px] text-white">
        <div className="relative grid gap-[28px] lg:gap-[48px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center">
          <div>
            <p className="flex items-center gap-[10px] font-poppins text-[13px] md:text-[14px] text-white/80">
              <span className="live-dot" aria-hidden="true" />
              {t.text("home.liveBadge")}
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="text-white/60">YouTube</span>
            </p>

            <h2
              id="live-2027-title"
              className="mt-[14px] font-redDisplay font-bold leading-[1.1] text-[28px] md:text-[36px] xl:text-[44px]"
            >
              {afterMidnight ? t.text("home.liveTitleAfter") : t.text("home.liveTitle")}
            </h2>

            <p className="mt-[14px] font-redDisplay font-light text-white/75 leading-[1.6] text-[15px] xl:text-[17px] max-w-[46ch]">
              {afterMidnight ? t.text("home.liveDescriptionAfter") : t.text("home.liveDescription")}
            </p>

            {/* Pendant la lecture, c'est la vidéo qui compte : le lecteur YouTube a quelques
                secondes de retard et deux décomptes décalés côte à côte sèmeraient le doute. */}
            {!afterMidnight && !playing && (
              <div className="mt-[26px]">
                <p className="font-poppins text-[13px] text-white/60">{t.text("home.liveCountdownLabel")}</p>
                <div
                  className="mt-[8px] flex items-end gap-[18px] md:gap-[26px]"
                  role="timer"
                  aria-live="off"
                >
                  {units.map(([value, label], i) => (
                    <div key={i} className="flex flex-col">
                      <span className="live-digits font-redDisplay font-light leading-none text-[38px] md:text-[48px] xl:text-[56px]">
                        {value}
                      </span>
                      <span className="mt-[6px] font-poppins text-[12px] text-white/55">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-[28px] flex flex-wrap items-center gap-x-[22px] gap-y-[12px]">
              {!playing && (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="custom-btn2 middle-out px-[22px] h-[46px] rounded-[5px] text-white font-poppins font-light text-[14px] xl:text-[15px] flex items-center gap-[10px]"
                >
                  <Play size={16} aria-hidden="true" />
                  {t.text("home.livePlay")}
                </button>
              )}
              <a
                href={WATCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-[8px] font-poppins text-[14px] text-white/80 underline-offset-4 hover:underline focus-visible:underline"
              >
                {t.text("home.liveOpenYoutube")}
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <div className="live-frame relative w-full overflow-hidden rounded-[16px] lg:rounded-[20px] bg-black" style={{ aspectRatio: "16 / 9" }}>
              {playing ? (
                <iframe
                  src={EMBED_URL}
                  title={t.text("home.livePlayerTitle")}
                  className="absolute inset-0 h-full w-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="live-poster group absolute inset-0 h-full w-full"
                  aria-label={t.text("home.livePlay")}
                >
                  <img
                    src={poster1280}
                    srcSet={`${poster768} 768w, ${poster1280} 1280w`}
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    alt={t.text("home.livePosterAlt")}
                    width={1280}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <span className="live-play" aria-hidden="true">
                    <Play size={30} fill="currentColor" />
                  </span>
                </button>
              )}
            </div>
            {!playing && (
              <p className="mt-[10px] font-poppins text-[12px] text-white/55">{t.text("home.livePrivacy")}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LiveCountdown;
