import React from "react";
import { ExternalLink } from "lucide-react";

import RichText from "@shared/components/rich-text";
import { useAppSelector } from "@shared/hooks/store-hooks";
import { useTranslations } from "@shared/i18n/translator";

/* ============================================================================
 * COMPTE À REBOURS 2027 EN DIRECT — SECTION TEMPORAIRE
 * MediaSmart diffuse un compte à rebours du Nouvel An sur YouTube, du
 * 20 décembre 2026 au 1er janvier 2027 à 20 h. Cette section le signale sous
 * le hero : un bandeau bg-surface aux bords d'« À propos », avec les tuiles de
 * compte à rebours du site (styles/components/countdown.css, celles de la
 * carte Voice Studio) à la place d'une illustration.
 *
 * Le lecteur YouTube n'est chargé qu'au clic : avant, aucune image, aucune
 * requête vers YouTube, aucun cookie. Le domaine youtube-nocookie.com est
 * autorisé dans la CSP (frame-src) et la Permissions-Policy de vercel.json.
 *
 * La section disparaît d'elle-même le 1er janvier à 20 h, sauf pour qui a
 * déjà cliqué sur le lecteur pendant sa visite : elle reste alors en place avec
 * un texte de fin, pour ne rien retirer sous son curseur ni lui faire perdre
 * le focus clavier. Ensuite, à supprimer : ce composant et son import dans
 * home-page.tsx, les clés home.live*, les règles .live-* de sections.css, les
 * modificateurs .launch-countdown-lg/-surface de countdown.css,
 * src/assets/images/live/, et la redirection /live de vercel.json avec son
 * test.
 * ========================================================================== */

const VIDEO_ID = "eN_d-M0wNxM";
const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
const EMBED_URL = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0&playsinline=1`;

/** Minuit, heure de Paris (UTC+1), le 1er janvier 2027. */
const NEW_YEAR_MS = Date.UTC(2026, 11, 31, 23, 0, 0);
/** Fin du direct : 1er janvier 2027, 20 h heure de Paris. */
const LIVE_END_MS = Date.UTC(2027, 0, 1, 19, 0, 0);

/** Durée de l'ouverture du lecteur (.live-reveal dans sections.css). */
const REVEAL_MS = 300;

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

/** L'heure courante, rafraîchie à chaque changement de seconde jusqu'à minuit,
 *  puis une fois par minute (les tuiles affichent 2027, plus rien ne bouge),
 *  et plus du tout après la fin du direct.
 *  null seulement au pré-rendu (scripts/prerender.mjs) : le HTML ne fige pas
 *  l'heure de la compilation. Le navigateur fait un createRoot, pas une
 *  hydratation, donc son premier rendu a déjà les bons chiffres. */
function useNow(): number | null {
  const [now, setNow] = React.useState<number | null>(() =>
    import.meta.env.SSR ? null : Date.now()
  );

  React.useEffect(() => {
    let timer = 0;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= LIVE_END_MS) return;
      const delay =
        t < NEW_YEAR_MS ? 1000 - (t % 1000) + 5 : Math.min(60_000, LIVE_END_MS - t + 5);
      timer = window.setTimeout(tick, delay);
    };
    // Au réveil de l'ordinateur ou au retour sur l'onglet, on se recale tout de
    // suite au lieu d'attendre la fin d'un délai qui peut aller jusqu'à une minute.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      window.clearTimeout(timer);
      tick();
    };
    tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return now;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** « 11 jours, 12 heures et 33 minutes » : les secondes ne sont dites que dans la
 *  dernière minute, pour que le nom accessible ne change qu'une fois par minute.
 *  Les pluriels viennent d'Intl, sans clé de traduction de plus. */
function spokenRemaining(left: Remaining, lang: string): string {
  const fmt = (value: number, unit: "day" | "hour" | "minute" | "second") =>
    new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "long" }).format(value);
  const parts = [
    left.days > 0 ? fmt(left.days, "day") : null,
    left.hours > 0 ? fmt(left.hours, "hour") : null,
    left.minutes > 0 ? fmt(left.minutes, "minute") : null,
  ].filter((p): p is string => p !== null);
  if (parts.length === 0) parts.push(fmt(left.seconds, "second"));
  return typeof Intl.ListFormat === "function"
    ? new Intl.ListFormat(lang, { style: "long", type: "conjunction" }).format(parts)
    : parts.join(", ");
}

const LiveCountdown: React.FC = () => {
  // Tous les hooks d'abord : rien ne doit se trouver sous le retour anticipé de fin de direct.
  const language = useAppSelector((state) => state.language.currentLanguage);
  const animationsEnabled = useAppSelector((state) => state.animations.enabled);
  const t = useTranslations(language);
  const now = useNow();
  const [open, setOpen] = React.useState(false);
  // Passe à true au premier clic et n'en redescend plus : après la fin, le bandeau
  // reste en place pour qui l'a utilisé, sinon fermer le lecteur ferait
  // disparaître la section sous le curseur, avec le focus clavier.
  const [used, setUsed] = React.useState(false);
  const frameRef = React.useRef<HTMLDivElement>(null);

  // Une fois le lecteur ouvert, on l'amène dans l'écran s'il dépasse en bas.
  React.useEffect(() => {
    if (!open) return undefined;
    const still =
      !animationsEnabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(
      () => {
        frameRef.current?.scrollIntoView({ block: "nearest", behavior: still ? "instant" : "smooth" });
      },
      still ? 0 : REVEAL_MS + 20
    );
    return () => window.clearTimeout(id);
  }, [open, animationsEnabled]);

  // Au pré-rendu, l'heure de la compilation décide du texte et de l'affichage.
  const clock = now ?? Date.now();
  // Direct terminé : la section s'efface, sauf pour qui s'en est servi.
  const ended = clock >= LIVE_END_MS;
  if (ended && !used) return null;

  const afterMidnight = clock >= NEW_YEAR_MS;
  const left = now === null || afterMidnight ? null : remainingUntil(NEW_YEAR_MS, now);
  const labels = [
    t.text("home.liveDays"),
    t.text("home.liveHours"),
    t.text("home.liveMinutes"),
    t.text("home.liveSeconds"),
  ];
  const tiles: Array<[string, string]> = afterMidnight
    ? ["2", "0", "2", "7"].map((digit) => [digit, "\u00a0"])
    : left
      ? [left.days, left.hours, left.minutes, left.seconds].map((v, i) => [pad(v), labels[i]])
      : labels.map((label) => ["––", label]);
  const timerA11y = left
    ? {
        role: "timer",
        "aria-label": `${t.text("home.liveCountdownLabel")} ${spokenRemaining(left, language)}`,
      }
    : { "aria-hidden": true as const };

  return (
    <section
      id="live-2027"
      aria-labelledby="live-2027-title"
      className="live-strip scroll-mt-[120px] w-full homepage-container px-[25px] md:px-[40px] lg:px-[50px] xl:px-[60px] 2xl:px-[70px] pb-[40px] mx-auto"
    >
      <div className="bg-surface rounded-[15px] lg:rounded-[20px] xl:rounded-[25px] 2xl:rounded-[30px] px-[20px] md:px-[40px] lg:px-[64px] xl:px-[80px] 2xl:px-[100px] py-[24px] md:py-[28px] xl:py-[32px]">
        <div
          className={`grid justify-items-center gap-y-[20px] text-center lg:mx-auto lg:max-w-[620px] lg:justify-items-start lg:text-left xl:mx-0 xl:max-w-none ${
            open ? "" : "xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-[80px]"
          }`}
        >
          <div className="max-w-[620px] xl:max-w-[560px] xl:col-start-1 xl:row-start-1">
            <RichText
              as="h2"
              id="live-2027-title"
              html={t.text(afterMidnight ? "home.liveTitleAfter" : "home.liveTitle")}
              className="it-service-title text-heading font-redDisplay font-bold text-[22px] md:text-[26px] 2xl:text-[30px] leading-[1.2]"
            />
            <p className="text-body text-pretty mt-[6px] font-poppins font-light text-[13px] md:text-[14px] xl:text-[15px] 2xl:text-[16px] leading-relaxed">
              {t.text(
                ended
                  ? "home.liveDescriptionEnded"
                  : afterMidnight
                    ? "home.liveDescriptionAfter"
                    : "home.liveDescription"
              )}
            </p>
          </div>

          {/* Pendant la lecture, c'est la vidéo qui compte : le lecteur YouTube a quelques
              secondes de retard et deux décomptes décalés côte à côte sèmeraient le doute. */}
          {!open && (
            <div
              {...timerA11y}
              className="launch-countdown launch-countdown-surface launch-countdown-lg xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:self-center xl:justify-self-end"
            >
              <div className="flex justify-center gap-[6px] md:gap-[10px]" aria-hidden="true">
                {tiles.map(([value, label], i) => (
                  <span key={i} className="launch-countdown-unit">
                    <span className="launch-countdown-value">{value}</span>
                    <span className="launch-countdown-label text-muted">{label}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="w-full xl:col-start-1 xl:row-start-2">
            <div className="flex flex-col items-center gap-[4px] sm:flex-row sm:justify-center sm:gap-[20px] lg:justify-start">
              <button
                type="button"
                onClick={() => {
                  setUsed(true);
                  setOpen((o) => !o);
                }}
                aria-expanded={open}
                aria-controls="live-2027-player"
                aria-describedby={open ? undefined : "live-2027-privacy"}
                className="custom-btn flex min-h-[44px] w-full max-w-[280px] sm:w-auto items-center justify-center rounded-[5px] px-[22px] font-poppins text-[14px] font-medium text-white"
              >
                <span className="custom-btn-inner">
                  {t.text(open ? "home.liveClose" : "home.livePlay")}
                </span>
              </button>
              <a
                href={WATCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent inline-flex min-h-[44px] items-center gap-1.5 font-poppins text-[13px] underline-offset-2 hover:underline"
              >
                <ExternalLink size={14} aria-hidden="true" />
                {t.text("home.liveOpenYoutube")}
                <span className="sr-only"> {t.text("home.liveNewTab")}</span>
              </a>
            </div>
            {!open && (
              <p
                id="live-2027-privacy"
                className="text-muted mt-[2px] font-poppins font-light text-[12px]"
              >
                {t.text("home.livePrivacy")}
              </p>
            )}
          </div>
        </div>

        <div
          id="live-2027-player"
          className="live-reveal"
          data-open={open}
          data-still={!animationsEnabled}
        >
          <div>
            {open && (
              <div className="pt-[22px] md:pt-[28px]">
                <div
                  ref={frameRef}
                  className="live-player relative mx-auto xl:ml-0 w-full aspect-video overflow-hidden rounded-[10px] lg:rounded-[12px] xl:rounded-[15px] 2xl:rounded-[20px] bg-[#14172d] scroll-mt-[120px] scroll-mb-[24px]"
                >
                  <iframe
                    src={EMBED_URL}
                    title={t.text("home.livePlayerTitle")}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="absolute inset-0 h-full w-full"
                  />
                </div>
                {!ended && (
                  <p className="text-muted mt-[10px] text-center xl:text-left font-poppins font-light text-[12px] md:text-[13px]">
                    {t.text("home.liveChatHint")}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LiveCountdown;
