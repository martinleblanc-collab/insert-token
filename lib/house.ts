import type { Game } from "./games";

const base = {
  maker: "house", makerName: "Insert Token", tool: "Claude", model: "Claude Opus 5.6", touch: true, kind: "house" as const, version: 1,
  ratingSum: 0, ratingCount: 0, featured: true, remix: true, description: "",
  created: Date.UTC(2026, 11, 30), updated: Date.UTC(2026, 11, 30),
};

/** Real gameplay, in public/house. */
const media = (slug: string) => ({ slug, clip: `/house/${slug}/clip.mp4`, shots: [1, 2, 3, 4].map((n) => `/house/${slug}/${n}.jpg`) });

/** Starter games. Claude wrote them for this site; the code is in /games. */
export const HOUSE: Game[] = [
  {
    ...base, ...media("pancake-tower"), title: "Pancake Tower", genre: "Arcade",
    tagline: "Stack pancakes as high as you can. Miss the edge and the stack gets narrower.",
    controls: "Tap, click or press Space to drop the pancake.",
    prompt: "Make a one-button stacking game about pancakes in a single HTML file. A pancake slides side to side above the stack. Tapping drops it, and any part that hangs over the edge is cut off and falls. A near-perfect drop snaps into place and three in a row grows the pancake back a little. Speed up slowly. Save the best score. It must work with touch, mouse and Space.",
  },
  {
    ...base, ...media("cargo-bike"), title: "Cargo Bike", genre: "Racing",
    tagline: "Ride a cargo bike through traffic, avoid the cars and collect buns.",
    controls: "Left and right arrow keys, or tap the left or right half of the screen.",
    prompt: "Make a three-lane endless riding game on canvas in one HTML file, seen from above. The player is a cargo bike delivering buns. Avoid parked cars, bollards and puddles, and collect buns. A row must never block all three lanes. The road speeds up over time. Arrow keys or tapping either half of the screen changes lane, with a quick lean animation. Show distance and buns, and save the best run.",
  },
  {
    ...base, ...media("fox-in-the-garden"), title: "Fox in the Garden", genre: "Strategy",
    tagline: "Plant hedges to trap the fox before it escapes the garden.",
    controls: "Tap an empty tile to plant a hedge. The fox then moves one tile. Trap it before it reaches the edge.",
    prompt: "Make a turn-based hex grid game in one HTML file. A fox starts in the middle of an 11 by 11 garden with some hedges already planted. Each turn I plant one hedge, then the fox takes one step along the shortest path to the edge, found with breadth-first search. I win if it can't reach the edge, and lose if it gets out. Track wins and fewest moves. Tiles need to be easy to tap on a phone.",
  },
  {
    ...base, ...media("lamplighter"), title: "Lamplighter", genre: "Puzzle",
    tagline: "Light every window in the building. Each tap also flips the windows next to it.",
    controls: "Tap a window to flip it and the windows next to it. Light them all.",
    prompt: "Make a Lights Out puzzle in one HTML file that looks like an apartment building at night. Tapping a window toggles it and its four neighbours. Generate each level by starting solved and applying random taps, so every level can be solved. Start on a 3 by 3 grid with two taps and get harder. Show the number of taps used and the par. Add undo and restart, and remember the level I reached.",
  },
  {
    ...base, ...media("soft-landing"), title: "Soft Landing", genre: "Simulation",
    tagline: "Land a spaceship on the moon before you run out of fuel.",
    controls: "Arrow keys: up for thrust, left and right to turn. On a phone, use the three buttons.",
    prompt: "Make a moon landing game on canvas in one HTML file. Real momentum: thrust pushes the way the ship points and gravity always pulls down. Generate rough ground with one flat landing pad. Landing needs low speed and an upright ship, and the readouts turn green when it's safe. Each level has a narrower pad and less spare fuel. Use arrow keys on desktop and three big buttons on touch screens.",
  },
];
