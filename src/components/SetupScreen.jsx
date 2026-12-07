import { useState, useEffect, useRef } from "react";
import { useTranslation, Trans } from "react-i18next";
import i18n from "../i18n";
import brand from "../../brand.json";
import { StreambertLogo, PlayIcon } from "./Icons";
import mascotPopcorn from "../assets/art/mascote-pipoca.webp";
import propClapper from "../assets/art/obj-claquete.webp";
import propTicket from "../assets/art/obj-ingresso.webp";
import propPlay from "../assets/art/obj-play.webp";
import propReel from "../assets/art/obj-rolo.webp";
import propStar from "../assets/art/obj-estrela.webp";

const GUIDE_URL = `https://github.com/${brand.repo}/blob/main/tmdb-tutorial.md`;

// 3D props floating around the mascot on the welcome screen
const PROPS = [
  { src: propClapper, cls: "setup-prop--clapper" },
  { src: propTicket, cls: "setup-prop--ticket" },
  { src: propPlay, cls: "setup-prop--play" },
  { src: propReel, cls: "setup-prop--reel" },
  { src: propStar, cls: "setup-prop--star" },
];

const TMDB_BASE = "https://api.themoviedb.org/3";

async function validateToken(token) {
  // Step 1: Can we reach TMDB at all?
  try {
    const pingRes = await fetch(`${TMDB_BASE}/configuration`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(7000),
    });

    // TMDB is reachable — now check the response
    if (pingRes.status === 401) {
      return { ok: false, reason: "invalid_token" };
    }
    if (pingRes.status === 403) {
      return { ok: false, reason: "forbidden" };
    }
    if (!pingRes.ok) {
      return { ok: false, reason: "tmdb_error", status: pingRes.status };
    }

    // Step 2: Run a real content request to confirm full API access
    const testRes = await fetch(`${TMDB_BASE}/trending/movie/week`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(7000),
    });
    if (!testRes.ok) {
      return { ok: false, reason: "api_error", status: testRes.status };
    }

    return { ok: true };
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return { ok: false, reason: "timeout" };
    }
    // Network failure — TMDB not reachable
    return { ok: false, reason: "unreachable" };
  }
}

function errorMessage(reason, status) {
  const key =
    {
      invalid_token: "invalidToken",
      forbidden: "forbidden",
      timeout: "timeout",
      unreachable: "unreachable",
    }[reason] || "unexpected";
  return {
    title: i18n.t(`setup.errors.${key}.title`),
    body:
      key === "unexpected" && status
        ? i18n.t("setup.errors.unexpected.bodyWithStatus", { status })
        : i18n.t(`setup.errors.${key}.body`),
  };
}

function ExternalLink({ href, className, children }) {
  return (
    <a
      className={className}
      href={href}
      onClick={(e) => {
        e.preventDefault();
        window.electron.openExternal(href);
      }}
    >
      {children}
    </a>
  );
}

export default function SetupScreen({ onSave, onSkip }) {
  const { t } = useTranslation();
  const [key, setKey] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null); // { title, body }
  const inputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      window.focus();
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async () => {
    const token = key.trim();
    if (!token) return;
    setChecking(true);
    setError(null);
    const result = await validateToken(token);
    setChecking(false);
    if (result.ok) {
      onSave(token);
    } else {
      setError(errorMessage(result.reason, result.status));
    }
  };

  return (
    <div className="apikey-modal setup">
      <div className="setup-stage" aria-hidden="true">
        <div className="setup-orbit" />
        {PROPS.map((p) => (
          <img
            key={p.cls}
            className={`setup-prop ${p.cls}`}
            src={p.src}
            alt=""
            draggable="false"
          />
        ))}
        <img
          className="setup-mascot"
          src={mascotPopcorn}
          alt=""
          draggable="false"
        />
        <div className="setup-floor" />
      </div>

      <div className="apikey-box setup-card">
        <div className="setup-brand">
          <span className="apikey-logo">
            <StreambertLogo />
          </span>
          <span className="apikey-title">{brand.name}</span>
        </div>
        <h1 className="setup-welcome">
          {t("setup.welcome", { app: brand.name })}
        </h1>
        <p className="setup-tagline">{t("setup.tagline")}</p>
        <p className="apikey-sub">
          <Trans
            i18nKey="setup.intro"
            components={{
              strong: <strong />,
              em: <em />,
              br: <br />,
              settingsLink: (
                <ExternalLink
                  className="apikey-link"
                  href="https://www.themoviedb.org/settings/api"
                />
              ),
              guideLink: <ExternalLink className="apikey-link" href={GUIDE_URL} />,
            }}
          />
        </p>
        <input
          className={`apikey-input${error ? " apikey-input-error" : ""}`}
          placeholder={t("setup.tokenPlaceholder")}
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && !checking && handleSubmit()}
          ref={inputRef}
          disabled={checking}
          spellCheck={false}
        />

        {error && (
          <div className="apikey-error-box">
            <div className="apikey-error-title">⚠ {error.title}</div>
            <div className="apikey-error-body">{error.body}</div>
          </div>
        )}

        <button
          className="btn btn-primary setup-go"
          onClick={handleSubmit}
          disabled={!key.trim() || checking}
        >
          {checking ? (
            <>
              <span className="apikey-spinner" /> {t("setup.checking")}
            </>
          ) : (
            <>
              <PlayIcon /> {t("setup.letsGo")}
            </>
          )}
        </button>

        {onSkip && (
          <button className="setup-skip" onClick={onSkip}>
            {t("setup.skip")}
          </button>
        )}
      </div>
    </div>
  );
}
