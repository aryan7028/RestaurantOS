"use client";

import { useEffect, useRef, useState } from "react";

// Beeps while any order is waiting to be accepted, and keeps the screen awake.
// Browsers only allow sound after someone taps, hence the button.
export function useAlert(waiting: number) {
  const [on, setOn] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!on || waiting === 0) return;
    const beep = () => {
      const context = audio.current!;
      const tone = context.createOscillator();
      tone.frequency.value = 880;
      tone.connect(context.destination);
      tone.start();
      tone.stop(context.currentTime + 0.4);
    };
    beep();
    const timer = setInterval(beep, 8_000);
    return () => clearInterval(timer);
  }, [on, waiting]);

  useEffect(() => {
    if (!on) return;
    const stayAwake = () => void navigator.wakeLock?.request("screen").catch(() => {});
    stayAwake();
    document.addEventListener("visibilitychange", stayAwake);
    return () => document.removeEventListener("visibilitychange", stayAwake);
  }, [on]);

  function turnOn() {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    setOn(true);
  }
  return { on, turnOn };
}
