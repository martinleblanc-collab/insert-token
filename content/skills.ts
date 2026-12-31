import type { Skill } from "@/lib/skills";

const base = { by: "house", byName: "Insert Token", created: Date.UTC(2026, 11, 31), live: true };

/** Skills that ship with the site. */
export const SKILLS: Skill[] = [
  {
    ...base, slug: "phone-ready", title: "Phone ready",
    summary: "Makes a browser game work well on phones. Use when a game only has keyboard controls, is cut off, scrolls or looks blurry on touch screens.",
    body: `Make the game fully playable with thumbs, and keep it exactly as it is on a computer.

## Controls
1. List every keyboard and mouse action. Give each one a touch equivalent.
2. Prefer the simplest that fits: tap anywhere, then tap left or right half, then swipe, then on-screen buttons.
3. On-screen buttons are at least 64 px, sit in the bottom corners and respond on pointerdown. Show them only on touch screens.
4. Use pointer events, so mouse and touch share the same code. Support two fingers at once when the game needs it.

## Screen
- Add \`<meta name="viewport" content="width=device-width, initial-scale=1">\`.
- Size the canvas to the window and again on resize and rotation. Scale for devicePixelRatio, capped at 2.
- Set \`touch-action: none\` and \`user-select: none\` on the game, so it doesn't scroll, zoom or select text.
- Keep buttons and scores clear of notches with \`env(safe-area-inset-*)\`.
- Nothing important sits where thumbs cover it. Text is at least 16 px.

## Other traps
- Sound starts on the first tap, because browsers block it before that. Include a mute button.
- Pause when the page is hidden.
- Base movement on elapsed time, because phones run at 60, 90 or 120 frames a second.

## Check
Go through a full round in your head at 390 by 844 px with touch only: start, play, lose, restart. Fix anything that needs a key. Then list what you changed.`,
  },
  {
    ...base, slug: "fair-levels", title: "Fair levels",
    summary: "Makes random levels that can always be won and get harder at the right pace. Use for endless runners, puzzles and any game that generates its own levels.",
    body: `Make every generated level possible, and make losing feel like the player's own mistake.

## Prove it can be won
Pick the method that fits and say in one sentence why it's a guarantee:
- **Build backwards.** For puzzles, start from the solved state and apply random legal moves.
- **Keep a path.** For runners and dodgers, choose the safe route first, then place obstacles only outside it. The route may only move as far as the player can in the time available.
- **Check with a solver.** Generate, solve with breadth-first search and throw away levels with no solution or a trivial one.

Trying again until it looks fine isn't a guarantee.

## Make it harder slowly
1. Write down every difficulty value: speed, gap, count, variety.
2. Raise one at a time. Let the player meet each new thing alone before mixing it with others.
3. Use a curve that flattens. Set a limit the best players can still handle.
4. After a hard stretch, give a short easy one.
5. The first 10 seconds teach the game. Nobody loses there by accident.

## Be fair
- Anything that can end the round is visible for at least 700 ms first.
- Random doesn't mean streaky: shuffle a bag of options instead of rolling a die each time.
- Use a seeded random function, so a level can be replayed, shared and debugged.

## Finish
Simulate 1,000 levels and report how many could be won, and how difficulty changes over them. All of them must be winnable.`,
  },
  {
    ...base, slug: "one-file-game", title: "One file, ready to publish",
    summary: "Turns any browser game into one HTML file that runs everywhere and uploads without changes. Use before publishing, or when the code is React or needs a build step.",
    body: `Deliver one complete HTML file that runs when it's opened, with nothing to install.

## Convert
1. Put all CSS in one \`<style>\` and all JavaScript in one \`<script>\`.
2. Replace React and similar with plain JavaScript and canvas or DOM. Keep the gameplay identical.
3. Draw images in code or embed small ones as data URLs. Make sounds with the Web Audio API.
4. If a library is truly needed, load one pinned version from a public CDN and say so.

## Make it safe to embed
The game may run in a sandboxed frame.
- Wrap localStorage in try/catch and keep saves small. Don't use cookies or IndexedDB.
- Don't open pop-ups, use alert or prompt, or send the player to another page.
- Never include API keys or passwords. Anyone can read the file.
- Take focus on the first tap, so keys work inside a frame.

## Before you hand it over
- It starts without a long explanation and restarts without reloading.
- It fills any window size and works with touch, mouse and keyboard.
- There are no errors in the console.
- The file ends with \`</html>\`. Never shorten it with "rest of code unchanged".

## Also give the player
A title of up to 40 characters, a short description of up to 90, a genre and one or two sentences on how to play. They need these to publish it.`,
  },
];
