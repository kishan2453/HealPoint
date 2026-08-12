import React, { useEffect, useRef, useState } from "react";
import { FaChevronDown, FaGlobe } from "react-icons/fa";
import { SUPPORTED_LANGS, useLanguage } from "../../../i18n";

/* HealPoint — language selector (English / हिंदी / ગુજરાતી). */
const LanguageSwitcher = () => {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const current =
    SUPPORTED_LANGS.find((item) => item.code === lang) || SUPPORTED_LANGS[0];

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleDocumentClick);
    return () => document.removeEventListener("mousedown", handleDocumentClick);
  }, []);

  return (
    <div className="lang-switcher" ref={rootRef} data-no-translate>
      <button
        type="button"
        className={`lang-switcher-trigger ${open ? "open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change language"
        title="Change language"
      >
        <FaGlobe aria-hidden="true" />
        <span className="lang-switcher-current">{current.native}</span>
        <FaChevronDown aria-hidden="true" />
      </button>

      {open && (
        <ul className="lang-switcher-menu" role="listbox" aria-label="Language">
          {SUPPORTED_LANGS.map((option) => (
            <li key={option.code} role="option" aria-selected={option.code === lang}>
              <button
                type="button"
                className={option.code === lang ? "active" : ""}
                onClick={() => {
                  setLang(option.code);
                  setOpen(false);
                }}
              >
                <span className="lang-switcher-flag" aria-hidden="true">
                  {option.flag}
                </span>
                <span className="lang-switcher-name">{option.native}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageSwitcher;