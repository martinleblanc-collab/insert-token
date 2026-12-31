import { Airplane, Atom, CastleTurret, Compass, Crosshair, FlagCheckered, Flask, GameController, HourglassMedium, Joystick, PuzzlePiece, Stairs, Strategy, TextAa } from "@phosphor-icons/react/dist/ssr";

// All icons on the site are Phosphor icons (MIT). Solid ("fill") for things, "bold" for arrows and actions.
const GENRE = {
  Arcade: Joystick, Puzzle: PuzzlePiece, Platformer: Stairs, Shooter: Crosshair, Strategy, "Real-time strategy": CastleTurret, Racing: FlagCheckered, Simulation: Airplane,
  Adventure: Compass, Word: TextAa, Idle: HourglassMedium, "Tech demo": Atom, Experimental: Flask,
} as const;
export function GenreIcon({ genre }: { genre: string }) {
  const Icon = GENRE[genre as keyof typeof GENRE] ?? GameController;
  return <Icon weight="fill" aria-hidden />;
}
