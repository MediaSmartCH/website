import React from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";

import {
  LIVE_END_MS,
  LIVE_PAGE_PATH,
  NEW_YEAR_MS,
  SWISS_LIVE,
  watchUrl,
} from "@features/live-2027/lib/lives";

import ArrowIcon from "@shared/components/arrow-icon";
import RichText from "@shared/components/rich-text";
import { useAppSelector } from "@shared/hooks/store-hooks";
import { useLangLink } from "@shared/hooks/use-localized-path";
import { useTranslations } from "@shared/i18n/translator";

/* ============================================================================
 * COMPTE À REBOURS 2027 EN DIRECT — SECTION TEMPORAIRE
 * MediaSmart diffuse un compte à rebours du Nouvel An sur YouTube, du
 * 20 décembre 2026 au 1er janvier 2027 à 20 h. Cette section le signale sous
 * le hero : un bandeau bg-surface aux bords d'« À propos », avec les tuiles de
 * compte à rebours du site (styles/components/countdown.css, celles de la
 * carte Voice Studio) à la place d'une illustration.
 *
 * La même section ouvre la page /compte-a-rebours-2027 (features/live-2027/),
 * faite pour la recherche Google. Avec la prop `page`, elle perd son bandeau, se
 * centre comme le haut des autres pages et agrandit les tuiles.
 *
 * Le lecteur YouTube n'est chargé qu'au clic : avant, aucune image, aucune
 * requête vers YouTube, aucun cookie. Le domaine youtube-nocookie.com est
 * autorisé dans la CSP (frame-src) et la Permissions-Policy de vercel.json.
 *
 * La section disparaît d'elle-même le 1er janvier à 20 h, sauf pour qui a
 * déjà cliqué sur le lecteur pendant sa visite : elle reste alors en place avec
 * un texte de fin, pour ne rien retirer sous son curseur ni lui faire perdre
 * le focus clavier. Sur la page, elle ne garde que son texte de fin, une fois le
 * lecteur refermé.
 *
 * La page, elle, sert encore : depuis le 2 janvier elle montre la vidéo de
 * remerciements et le bouton pour s'abonner (features/live-2027/components/), et
 * mediasmart.ch/live, écrit sous toutes les vidéos de la chaîne, y mène.
 *
 * Quand elle ne servira plus, à supprimer :
 *   - ce composant et son import dans home-page.tsx, les clés home.live*, les
 *     règles .live-* de sections.css, les modificateurs
 *     .launch-countdown-lg/-xl/-surface de countdown.css,
 *     src/assets/images/live/, et la redirection /live de vercel.json avec son
 *     test ;
 *   - la page : src/features/live-2027/, sa route dans router.tsx, ses entrées
 *     dans prerender.tsx, page-top-backdrop.tsx, route-seo-data.json et
 *     sitemap.xml, et la clé "live-2027" de route-meta.ts avec buildPageVideo
 *     et son test ;
 *   - dans vercel.json, remplacer ses deux « rewrites » par deux redirections
 *     301 vers /fr et /en, comme pour video-services : Google connaîtra
 *     l'adresse, elle ne doit pas finir en 404.
 * ========================================================================== */

const WATCH_URL = watchUrl(SWISS_LIVE.videoId);
const EMBED_URL = `https://www.youtube-nocookie.com/embed/${SWISS_LIVE.videoId}?autoplay=1&rel=0&playsinline=1`;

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
 *  puis à chaque minute ronde (les tuiles affichent 2027, plus rien ne bouge),
 *  et plus du tout après `endMs`, la fin du direct si rien n'est précisé.
 *  null seulement au pré-rendu (scripts/prerender.mjs) : le HTML ne fige pas
 *  l'heure de la compilation. Le navigateur fait un createRoot, pas une
 *  hydratation, donc son premier rendu a déjà les bons chiffres. */
export function useNow(endMs: number = LIVE_END_MS): number | null {
  const [now, setNow] = React.useState<number | null>(() =>
    import.meta.env.SSR ? null : Date.now()
  );

  React.useEffect(() => {
    let timer = 0;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= endMs) return;
      // Chaque live commence 2027 et s'arrête à une minute ronde : tout change en même temps.
      const step = t < NEW_YEAR_MS ? 1000 : 60_000;
      timer = window.setTimeout(tick, step - (t % step) + 5);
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
  }, [endMs]);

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

/** « jours », « heures »… : le mot entier sous les grandes tuiles de la page, accordé
 *  avec leur nombre. Au pré-rendu, il n'y a pas encore de nombre : le pluriel. */
const unitName = (
  lang: string,
  unit: "day" | "hour" | "minute" | "second",
  count = 2
): string =>
  new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "long" })
    .formatToParts(count)
    .find((part) => part.type === "unit")?.value ?? "";

type LiveCountdownProps = {
  /** Sur /compte-a-rebours-2027 : la section est le haut de la page. Son titre
   *  devient le h1, et elle reste en place une fois le direct terminé. */
  page?: boolean;
};

const LiveCountdown: React.FC<LiveCountdownProps> = ({ page = false }) => {
  // Tous les hooks d'abord : rien ne doit se trouver sous le retour anticipé de fin de direct.
  const language = useAppSelector((state) => state.language.currentLanguage);
  const animationsEnabled = useAppSelector((state) => state.animations.enabled);
  const t = useTranslations(language);
  const { L } = useLangLink();
  const now = useNow();
  const [open, setOpen] = React.useState(false);
  // Passe à true au premier clic et n'en redescend plus : après la fin, le bandeau
  // reste en place pour qui l'a utilisé, sinon fermer le lecteur ferait
  // disparaître la section sous le curseur, avec le focus clavier.
  const [used, setUsed] = React.useState(false);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const introRef = React.useRef<HTMLParagraphElement>(null);

  // Sur la page, les boutons partent avec la fin du direct. Si l'un d'eux a le focus
  // clavier, il passe au texte de fin, juste au-dessus, au lieu de se perdre. React
  // appelle ce nettoyage avant de retirer les boutons ; sans useCallback, ce serait à
  // chaque seconde.
  const controlsRef = React.useCallback(
    (controls: HTMLDivElement | null) => () => {
      if (controls?.contains(document.activeElement)) {
        introRef.current?.focus({ preventScroll: true });
      }
    },
    []
  );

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
  // Direct terminé : la section s'efface, sauf pour qui s'en est servi. La page,
  // elle, garde son titre et le texte de fin, sans rien à lancer : seul un lecteur
  // encore ouvert reste, le temps de le fermer.
  const ended = clock >= LIVE_END_MS;
  const idle = ended && !(page ? open : used);
  if (idle && !page) return null;

  const afterMidnight = clock >= NEW_YEAR_MS;
  const title = afterMidnight ? "liveTitleAfter" : page ? "livePageTitle" : "liveTitle";
  const description = ended
    ? "liveDescriptionEnded"
    : afterMidnight
      ? "liveDescriptionAfter"
      : page
        ? "livePageDescription"
        : "liveDescription";
  const left = now === null || afterMidnight ? null : remainingUntil(NEW_YEAR_MS, now);
  const labels = page
    ? [
        unitName(language, "day", left?.days),
        unitName(language, "hour", left?.hours),
        unitName(language, "minute", left?.minutes),
        unitName(language, "second", left?.seconds),
      ]
    : [
        t.text("home.liveDays"),
        t.text("home.liveHours"),
        t.text("home.liveMinutes"),
        t.text("home.liveSeconds"),
      ];
  // Sur le bandeau, l'espace insécable garde la hauteur des tuiles à minuit. Dans les
  // grandes tuiles de la page, elle décentrerait les chiffres : pas d'étiquette du tout.
  const tiles: Array<[string, string]> = afterMidnight
    ? ["2", "0", "2", "7"].map((digit) => [digit, page ? "" : "\u00a0"])
    : left
      ? [left.days, left.hours, left.minutes, left.seconds].map((v, i) => [pad(v), labels[i]])
      : labels.map((label) => ["––", label]);
  const timerA11y = left
    ? {
        role: "timer",
        "aria-label": `${t.text("home.liveCountdownLabel")} ${spokenRemaining(left, language)}`,
      }
    : { "aria-hidden": true as const };
  const intro = (
    <p
      ref={introRef}
      tabIndex={page ? -1 : undefined}
      className={`text-body text-pretty font-poppins font-light text-[13px] md:text-[14px] xl:text-[15px] 2xl:text-[16px] leading-relaxed ${
        page ? "max-w-[600px]" : "mt-[6px]"
      }`}
    >
      {t.text(`home.${description}`)}
    </p>
  );

  return (
    <section
      id="live-2027"
      aria-labelledby="live-2027-title"
      className={`live-strip scroll-mt-[120px] w-full homepage-container px-[25px] md:px-[40px] lg:px-[50px] xl:px-[60px] 2xl:px-[70px] mx-auto ${
        // Les marges hautes de LandingHero, pour s'ouvrir à la même hauteur que les autres pages.
        page
          ? "pt-[97px] pb-[44px] md:pt-[154px] md:pb-[60px] lg:pt-[136px] xl:pt-[140px]"
          : "pb-[40px]"
      }`}
    >
      <div
        className={
          page
            ? undefined
            : "bg-surface rounded-[15px] lg:rounded-[20px] xl:rounded-[25px] 2xl:rounded-[30px] px-[20px] md:px-[40px] lg:px-[64px] xl:px-[80px] 2xl:px-[100px] py-[24px] md:py-[28px] xl:py-[32px]"
        }
      >
        <div
          className={`grid justify-items-center text-center ${
            page
              ? "gap-y-[22px] md:gap-y-[28px]"
              : `gap-y-[20px] lg:mx-auto lg:max-w-[620px] lg:justify-items-start lg:text-left xl:mx-0 xl:max-w-none ${
                  open ? "" : "xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-[80px]"
                }`
          }`}
        >
          {page ? (
            <h1
              id="live-2027-title"
              className="text-heading text-balance font-redDisplay font-bold leading-[1.2] text-[28px] md:text-[36px] lg:text-[42px] xl:text-[46px] 2xl:text-[54px]"
            >
              <RichText
                as="span"
                html={t.text(`home.${title}`)}
                className="it-service-title block"
              />
              {!afterMidnight && (
                <>
                  {" "}
                  <span className="text-body mt-[6px] block text-[17px] font-medium md:text-[21px] lg:text-[24px] 2xl:text-[28px]">
                    {t.text("home.livePageTitleZone")}
                  </span>
                </>
              )}
            </h1>
          ) : (
            <div className="max-w-[620px] xl:max-w-[560px] xl:col-start-1 xl:row-start-1">
              <RichText
                as="h2"
                id="live-2027-title"
                html={t.text(`home.${title}`)}
                className="it-service-title text-heading font-redDisplay font-bold text-[22px] md:text-[26px] 2xl:text-[30px] leading-[1.2]"
              />
              {intro}
            </div>
          )}

          {/* Pendant la lecture, c'est la vidéo qui compte : le lecteur YouTube a quelques
              secondes de retard et deux décomptes décalés côte à côte sèmeraient le doute. */}
          {!open && (
            <div
              {...timerA11y}
              className={`launch-countdown launch-countdown-surface ${
                page
                  ? "launch-countdown-xl"
                  : "launch-countdown-lg xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:self-center xl:justify-self-end"
              }`}
            >
              <div className="flex justify-center gap-[6px] md:gap-[10px]" aria-hidden="true">
                {tiles.map(([value, label], i) => (
                  <span key={i} className="launch-countdown-unit">
                    <span className="launch-countdown-value">{value}</span>
                    {label && <span className="launch-countdown-label text-muted">{label}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {page && intro}

          {!idle && (
            <div
              ref={page ? controlsRef : undefined}
              className={page ? "w-full" : "w-full xl:col-start-1 xl:row-start-2"}
            >
              <div
                className={`flex flex-col items-center gap-[4px] sm:flex-row sm:justify-center sm:gap-[20px] ${
                  page ? "" : "lg:justify-start"
                }`}
              >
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
              {!page && !ended && (
                <Link
                  to={L(LIVE_PAGE_PATH)}
                  className="text-accent inline-flex min-h-[44px] items-center gap-1.5 font-poppins text-[13px] underline-offset-2 hover:underline"
                >
                  {t.text("home.livePageLink")}
                  <ArrowIcon />
                </Link>
              )}
            </div>
          )}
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
                  className={`live-player relative mx-auto w-full aspect-video overflow-hidden rounded-[10px] lg:rounded-[12px] xl:rounded-[15px] 2xl:rounded-[20px] bg-[#14172d] scroll-mt-[120px] scroll-mb-[24px] ${
                    page ? "" : "xl:ml-0"
                  }`}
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
                  <p
                    className={`text-muted mt-[10px] text-center font-poppins font-light text-[12px] md:text-[13px] ${
                      page ? "" : "xl:text-left"
                    }`}
                  >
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
