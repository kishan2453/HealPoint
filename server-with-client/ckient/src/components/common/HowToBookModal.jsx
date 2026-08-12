import React, { useEffect, useRef, useState } from "react";
import { FaPlayCircle, FaPlay, FaTimes } from "react-icons/fa";
import { useLanguage } from "../../i18n";
import API from "../../Api/API";

/* ============================================================
   "How to Book a Doctor?" — user-side video guide modal.
   The guide video URL is managed by the Super Admin (Platform
   Settings). The modal reads the saved URL at runtime and falls
   back gracefully when none is configured.
   ============================================================ */

const HowToBookGuide = ({ variant = "default" }) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const modalRef = useRef(null);

  // Load the Super Admin-configured guide video URL (public endpoint).
  useEffect(() => {
    let active = true;
    API.get("/settings/public")
      .then((res) => {
        if (active) setVideoUrl(res?.data?.guideVideoUrl || "");
      })
      .catch(() => {
        if (active) setVideoUrl("");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    if (open) document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
    return undefined;
  }, [open]);

  /* HTML5 <video controls> provides play / pause / seek / volume /
     fullscreen natively and works on touch devices — no autoplay. */
  return (
    <>
      {variant === "header" ? (
        <button
          type="button"
          className="howto-nav-toggle"
          onClick={() => setOpen(true)}
          title={t("How to Book a Doctor?")}
          aria-label={t("How to Book a Doctor?")}
        >
          <FaPlayCircle className="howto-nav-toggle-icon" aria-hidden="true" />
          <span>{t("How to Book")}</span>
        </button>
      ) : (
        <button
          type="button"
          className="howto-toggle"
          onClick={() => setOpen(true)}
        >
          <FaPlayCircle className="howto-toggle-icon" aria-hidden="true" />
          <span className="howto-toggle-copy">
            <strong>{t("Not sure how to book a doctor?")}</strong>
            <small>{t("Watch How to Book")}</small>
          </span>
        </button>
      )}

      {open && (
        <div
          className="howto-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t("How to Book a Doctor?")}
          onClick={() => setOpen(false)}
        >
          <div
            className="howto-modal"
            ref={modalRef}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="howto-modal-head">
              <div>
                <h2>{t("How to Book a Doctor?")}</h2>
                <p>{t("A short walkthrough of the HealPoint booking flow.")}</p>
              </div>
              <button
                type="button"
                className="howto-modal-close"
                onClick={() => setOpen(false)}
                aria-label={t("Close")}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>

            <div className="howto-modal-body">
              {videoUrl ? (
                <video
                  className="howto-video"
                  src={videoUrl}
                  controls
                  preload="metadata"
                  playsInline
                >
                  {t("Your browser does not support the video tag.")}
                </video>
              ) : (
                <div className="howto-video-placeholder">
                  <FaPlay aria-hidden="true" />
                  <p>
                    {t("The video guide is on its way. Check back soon.")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HowToBookGuide;