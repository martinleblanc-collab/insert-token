import { InstagramLogo, XLogo } from "@phosphor-icons/react/dist/ssr";

/** Social profiles, shown on the About page and in the footer. Martin's own for now; swap in Insert Token's when they exist. */
export const SOCIAL = [
  { name: "X", handle: "@martinleblanc", href: "https://x.com/martinleblanc", Icon: XLogo },
  { name: "Instagram", handle: "@martin_leblanc", href: "https://www.instagram.com/martin_leblanc/", Icon: InstagramLogo },
];

export function SocialButtons() {
  return <div className="row">{SOCIAL.map(({ name, handle, href, Icon }) => <a key={href} className="btn btn-secondary" href={href} target="_blank" rel="noreferrer"><Icon weight="fill" aria-hidden />{handle} on {name}</a>)}</div>;
}
