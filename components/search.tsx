import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";

/** One field, no separate button: the arrow shows up once there's something to search for. */
export function Search({ value, placeholder = "Search games" }: { value?: string; placeholder?: string }) {
  return (
    <label className="search-box">
      <MagnifyingGlass weight="bold" aria-hidden />
      <span className="sr">Search games</span>
      <input name="q" type="search" defaultValue={value} placeholder={placeholder} enterKeyHint="search" autoComplete="off" />
      <button aria-label="Search"><ArrowRight weight="bold" aria-hidden /></button>
    </label>
  );
}
