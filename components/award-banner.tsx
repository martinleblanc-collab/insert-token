"use client";
import { useState } from "react";
import { Copy } from "@phosphor-icons/react/dist/ssr";
import { SITE } from "@/lib/site";

type Props = { origin: string; code: string; slug: string; title: string; award: string; image: string; hosted: boolean };

const snippet = ({ origin, code, slug, title, award, image, hosted }: Props) => `${title}, the game we made, is ${award} on ${SITE.name}. Add the award banner to the game.

Image: ${image}
Link: ${origin}/games/${slug}
Text for screen readers: ${award} on ${SITE.name}

1. Show the banner on the title screen or the main menu, where there's free space. Never show it during play, and never let it cover buttons, text or controls. If the game has no title screen or menu, ask me where it should go.
2. Show it 360 pixels wide and 48 high, or 270 by 36 on phones. Keep its shape and colors. If the game draws everything on a canvas, put a normal HTML image on top of the canvas and hide it when play starts.
3. Clicking it opens the link in a new tab, with rel="noopener".${hosted ? ` ${SITE.name} runs the game in a frame that can't open links, so when window.self !== window.top, show only the image.` : ""} A click on the banner must not also start or control the game.
4. If the image can't load, hide the banner. The game has to work the same without it.
5. Run the game, on a computer and in a phone size, and look at the result. Show me a screenshot and wait for my OK.
${hosted ? `6. Send the new version, as one HTML file or a zip with index.html at the top. The code only works for this game and for 24 hours, so don't save it.

curl -sS -X POST ${origin}/publish/update \\
  -H "Authorization: Bearer ${code}" \\
  -F "file=@game.html"` : "6. Then put the new version online the way we normally do."}`;

/** On the page of a game that won, for its developer only. */
export function AwardBanner(props: Props) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const text = snippet(props);
  return (
    <section id="banner" className="snippet">
      <h2>Show the award in your game</h2>
      <p>{props.title} is {props.award}. Paste this snippet where you made the game, and your AI adds this banner to the title screen. It shows you the result first.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="award-banner" src={props.image.replace(props.origin, "")} width={360} height={48} alt={`The banner: ${props.award} on ${SITE.name}`} />
      <div className="row"><button type="button" className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => setState("copied"), () => setState("failed"))}><Copy weight="fill" aria-hidden />{state === "copied" ? "Copied" : "Copy snippet"}</button><a className="btn btn-secondary" href={props.image.replace(props.origin, "")} download={`${props.slug}-award.png`}>Download the image</a></div>
      <p className="small" aria-live="polite">{state === "copied" ? "Now paste it into your AI." : state === "failed" ? "Your browser blocked copying. Open the snippet below and copy it by hand." : props.hosted ? "Only you can see this. The snippet works for 24 hours and changes the game in your name, so keep it to yourself." : "Only you can see this."}</p>
      <details className="inline-form"><summary>See the snippet</summary><pre className="code">{text}</pre></details>
    </section>
  );
}
