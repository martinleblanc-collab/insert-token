"use client";

let click: HTMLAudioElement | undefined;
/** Fetches the sound when someone points at a Play button, so it's ready for the click. */
export function readySound() {
  if (click) return;
  click = new Audio("/sounds/play.mp3");
  click.preload = "auto";
}
export function playSound() {
  readySound();
  click!.currentTime = 0;
  click!.play().catch(() => {});
}
