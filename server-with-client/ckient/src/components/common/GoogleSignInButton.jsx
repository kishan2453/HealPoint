import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import toast from "../../utils/notify";
import { googleLogin } from "../../redux/actions/authActions";

// Client id is public by nature (like an app id). The secret never leaves the
// server: the browser only ever produces a one-time authorization code.
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const GIS_SRC = "https://accounts.google.com/gsi/client";

let gisScriptPromise = null;

const loadGisScript = () => {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) {
    return gisScriptPromise;
  }
  gisScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(script);
  });
  return gisScriptPromise;
};

/* Official multicolor Google "G" mark */
const GoogleGIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

const CANCEL_MESSAGE = "Google Sign-In was cancelled. You are still logged out.";

/**
 * "Continue with Google" — real Google OAuth (authorization code + popup).
 * Used on the patient Login and Register pages. On success the auth slice
 * stores { token, user } exactly like the email/password login, so the page
 * handles navigation. On failure/cancel the user is never logged in and a
 * professional message is shown.
 */
const GoogleSignInButton = () => {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);

  const codeClientRef = useRef(null);
  const busyRef = useRef(false);
  const gotCodeRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const cleanup = () => {
    clearTimers();
    window.removeEventListener("focus", handleWindowFocus);
  };

  const handleWindowFocus = () => {
    // When the user dismisses Google's consent popup the window receives focus
    // again but no code is delivered. Wait briefly so a successful popup has
    // time to post its message before treating a return as "cancelled".
    const t = window.setTimeout(() => {
      if (busyRef.current && !gotCodeRef.current) {
        busyRef.current = false;
        setBusy(false);
        cleanup();
        toast(CANCEL_MESSAGE);
      }
    }, 800);
    timersRef.current.push(t);
  };

  const handleCallback = (response) => {
    if (response?.error) {
      const cancelled =
        response.error === "access_denied" || response.error === "user_cancel";
      gotCodeRef.current = true;
      busyRef.current = false;
      setBusy(false);
      cleanup();
      toast(cancelled ? CANCEL_MESSAGE : "Google Sign-In failed. Please try again.");
      return;
    }

    const code = response?.code;
    if (!code) {
      gotCodeRef.current = true;
      busyRef.current = false;
      setBusy(false);
      cleanup();
      toast.error("Google Sign-In failed. Please try again.");
      return;
    }

    gotCodeRef.current = true;
    clearTimers();
    window.removeEventListener("focus", handleWindowFocus);

    dispatch(googleLogin(code))
      .unwrap()
      .catch(() => {
        // Error surfaced by the page via the auth slice (rejected -> toast).
      })
      .finally(() => {
        busyRef.current = false;
        setBusy(false);
      });
  };
// Preload the Google Identity Services script so a later click can start the
  // consent popup synchronously (keeps the user-gesture requirement for popups).
  useEffect(() => {
    loadGisScript()
      .then(() => setScriptReady(true))
      .catch(() => setScriptReady(false));
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClick = () => {
    if (!GOOGLE_CLIENT_ID) {
      toast.error(
        "Google Sign-In is not configured yet. Please try again later."
      );
      return;
    }
    if (busyRef.current) return;

    if (!window.google?.accounts?.oauth2) {
      if (scriptReady) {
        toast.error("Google Sign-In is unavailable. Please try again.");
      } else {
        toast.error("Google Sign-In is still loading. Please click again.");
      }
      return;
    }

    busyRef.current = true;
    gotCodeRef.current = false;
    setBusy(true);

    try {
      codeClientRef.current = window.google.accounts.oauth2.initCodeClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: "openid email profile",
        ux_mode: "popup",
        redirect_uri: "postmessage",
        callback: handleCallback,
      });

      window.addEventListener("focus", handleWindowFocus);

      // Safety net: if the consent screen never returns (blocked popup, etc.)
      const t = window.setTimeout(() => {
        if (busyRef.current && !gotCodeRef.current) {
          busyRef.current = false;
          setBusy(false);
          cleanup();
          toast(CANCEL_MESSAGE);
        }
      }, 60 * 1000);
      timersRef.current.push(t);

      codeClientRef.current.requestCode();
    } catch (error) {
      console.error("Google Sign-In init failed:", error);
      busyRef.current = false;
      setBusy(false);
      cleanup();
      toast.error("Google Sign-In could not be started. Please try again.");
    }
  };

  return (
    <button
      type="button"
      className="google-signin-btn"
      onClick={handleClick}
      disabled={busy}
      aria-busy={busy}
    >
      {busy ? (
        <span className="google-signin-spinner" aria-hidden="true" />
      ) : (
        <GoogleGIcon />
      )}
      <span>{busy ? "Connecting to Google..." : "Continue with Google"}</span>
    </button>
  );
};

export default GoogleSignInButton;