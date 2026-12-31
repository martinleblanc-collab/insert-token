/** The logo: a token with a play button, cut at the same 45 degrees as the buttons. One color, taken from the text around it. */
export function Coin({ size = 28 }: { size?: number }) {
  return (
    <svg className="coin" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" strokeLinejoin="round" d="M8 0L20 0L28 8L28 20L20 28L8 28L0 20L0 8ZM9.8 3L18.2 3L25 9.8L25 18.2L18.2 25L9.8 25L3 18.2L3 9.8ZM11 5L17 5L23 11L23 17L17 23L11 23L5 17L5 11ZM11 9L19.5 14L11 19Z" />
    </svg>
  );
}
