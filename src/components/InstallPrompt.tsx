import React, { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Button } from "./Button";
import styles from "./InstallPrompt.module.css";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const KEY = "dmh-install-dismissed";
const HIDE_DAYS = 7;

function recentlyDismissed(): boolean {
  try {
    const t = Number(window.localStorage.getItem(KEY));
    return t > 0 && Date.now() - t < HIDE_DAYS * 86400000;
  } catch {
    return false;
  }
}

function isInstalled(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

function isIosSafari(): boolean {
  const ua = window.navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
}

/** A small floating card that offers to put the DMH app on the student's phone. */
export default function InstallPrompt() {
  const { pathname } = useLocation();
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isInstalled() || recentlyDismissed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
      setOpen(true);
    };
    const onInstalled = () => setOpen(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    let timer: number | undefined;
    if (isIosSafari()) {
      setIos(true);
      timer = window.setTimeout(() => setOpen(true), 2500);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(KEY, String(Date.now()));
    } catch {
      // Not being able to remember the choice is fine.
    }
  };

  const install = async () => {
    if (!event) return;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted") setOpen(false);
      else dismiss();
    } catch {
      dismiss();
    }
    setEvent(null);
  };

  // Stay out of the way while a student is writing an exam.
  if (!open || pathname.startsWith("/portal/exam")) return null;

  return (
    <div className={styles.card} role="dialog" aria-label="Install the DMH app">
      <img src="/icons/icon-192.png" alt="" className={styles.icon} width={48} height={48} />
      <div className={styles.text}>
        <strong>Get the DMH app</strong>
        {ios && !event ? (
          <span>
            Tap the <b>Share</b> button, then <b>Add to Home Screen</b>.
          </span>
        ) : (
          <span>Install it on your phone for quick access to lessons, live sessions and exams.</span>
        )}
      </div>
      <div className={styles.actions}>
        {event && (
          <Button size="sm" onClick={() => void install()}>
            Install
          </Button>
        )}
        <button type="button" className={styles.close} onClick={dismiss} aria-label="Dismiss">
          ×
        </button>
      </div>
    </div>
  );
}
