"use client";
import Link from "next/link";
import { useState } from "react";
import { Copy } from "@phosphor-icons/react/dist/ssr";
import { GENRES, SITE, TOOLS } from "@/lib/site";

const snippet = (origin: string, code: string, from?: { slug: string; title: string }) => `Publish the game we made on ${SITE.name} (${origin}), a site for games made with AI.

1. First decide how it goes in:
   - Is the game already online on its own site, or does it need its own server, such as for accounts, shared leaderboards or multiplayer? Then don't upload it. It goes in as a link, and the Play button opens that site.
   - Otherwise, get the game ready as one HTML file that runs on its own, or a zip with index.html at the top. No build step, 100 MB at most, and smaller loads faster. It runs in a sandboxed iframe: localStorage works, but cookies, IndexedDB and pop-ups don't.
2. Make the images and video for the game page. Run the game in a browser, play it and capture real gameplay, not the menu:
   - a 16:9 cover, 1280x720 or larger
   - 4 to 6 screenshots in the same size, each showing something different
   - a 10 to 30 second gameplay video, MP4 (H.264) or WebM, best under 20 MB so it starts fast
   Look at every image before you use it. If you can't run a browser here, skip this and tell me.
3. Suggest a title, a short description, a genre and how to play. List the services we used for art, music, voices or 3D models. Ask me if others may remix the game. Then wait for my OK. A moderator looks at new games before they're public.${from ? `\n   It's a remix of ${from.title}, so give it a new name.` : ""}
4. Send the game. The code publishes one game in my name and works for 24 hours, so don't save it or put it in a repo.

curl -sS -X POST ${origin}/publish \\
  -H "Authorization: Bearer ${code}" \\
  -F "file=@game.html" \\
  --form-string "title=UP TO 40 CHARACTERS" \\
  --form-string "tagline=THE SHORT DESCRIPTION, UP TO 90 CHARACTERS" \\
  --form-string "genre=ONE OF THE GENRES BELOW" \\
  --form-string "controls=KEYS, TAPS AND THE GOAL, UP TO 300 CHARACTERS" \\
  --form-string "made_with=ONE OF THE APPS BELOW" \\
  --form-string "model=YOUR MODEL NAME AND VERSION, OR EMPTY IF UNSURE" \\
  --form-string "services=OTHER SERVICES WE USED, SEPARATED BY COMMAS, SUCH AS MAGNIFIC, EPIDEMIC SOUND" \\
  --form-string "works_on_phones=YES ONLY IF IT HAS TOUCH CONTROLS, OTHERWISE NO" \\
  --form-string "allow_remixes=MY ANSWER, YES OR NO" \\${from ? `\n  --form-string "remix_of=${from.slug}" \\` : ""}
  --form-string "owns_rights=yes"

For a link, leave out the file line and send this instead: --form-string "url=https://..."

Is the file over 4 MB? Get an upload link first, send the file as the answer explains, and replace the file line with --form-string "upload=THE ID FROM THE ANSWER":

curl -sS -X POST ${origin}/publish/file -H "Authorization: Bearer ${code}" --form-string "name=game.zip"

Genres: ${GENRES.join(", ")}
Apps: ${TOOLS.join(", ")}

5. If it answers with an error, fix that and send it again. If it worked, the answer has a command for sending the cover, the screenshots and the video. Send them one by one.
6. Give me the link to the page, and tell me that it's under review. I get a notification on the site when it's decided.

If you can't reach the internet from here, don't look for a way around it. Give me the whole HTML file and the details from step 3, and I'll paste them in at ${origin}/submit${from ? `?remix=${from.slug}` : ""}`;

export function AgentSnippet({ origin, code, from }: { origin: string; code: string; from?: { slug: string; title: string } }) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const text = snippet(origin, code, from);
  return (
    <section className="snippet">
      <h2>Let your AI publish it</h2>
      <p>Copy this and paste it where you made the game. Your AI captures screenshots and a video, suggests a title and description, waits for your OK and publishes it.</p>
      <div className="row"><button type="button" className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => setState("copied"), () => setState("failed"))}><Copy weight="fill" aria-hidden />{state === "copied" ? "Copied" : "Copy snippet"}</button></div>
      <p className="small" aria-live="polite">{state === "copied" ? "Now paste it into your AI." : state === "failed" ? "Your browser blocked copying. Open the snippet below and copy it by hand." : <>By copying it you confirm that the game is yours to share and follows <Link href="/rules" target="_blank">the rules</Link>.</>}</p>
      <details className="inline-form"><summary>See the snippet</summary><pre className="code">{text}</pre></details>
      <p className="small">It publishes by itself in Claude Code, Codex, Cursor and other agents that can reach the internet. A chat app will usually hand you the code to paste in below, unless you <Link href="/connect">connect it once</Link>. The snippet works for one game and 24 hours. Keep it to yourself, because it publishes in your name.</p>
      <p className="small">Planning updates? Get the <Link href="/skills/insert-token">Insert Token skill</Link>. Your agent can then publish the game and keep it updated, without a new snippet each time.</p>
    </section>
  );
}

const update = (title: string, origin: string, code: string, slug: string) => `Update ${title}, the game we made, on ${SITE.name}. Its page is ${origin}/games/${slug}

Ask me what I want to do, and do only that. Show me what you'll send and wait for my OK. The code only works for this game and for 24 hours, so don't save it.

A. Open the game on its own site instead of the copy on ${SITE.name}. Do this if the game is already online, or if it needs its own server, such as for accounts, shared leaderboards or multiplayer.

curl -sS -X POST ${origin}/publish/update \\
  -H "Authorization: Bearer ${code}" \\
  --form-string "url=https://..."

B. Send a new version of the game, as one HTML file or a zip with index.html at the top, 100 MB at most. Over 4 MB, get an upload link first: curl -sS -X POST ${origin}/publish/file -H "Authorization: Bearer ${code}" --form-string "name=game.zip". Then send --form-string "upload=..." instead of the file line.

curl -sS -X POST ${origin}/publish/update \\
  -H "Authorization: Bearer ${code}" \\
  -F "file=@game.html"

C. Change the text. Send only what changes, with the same command and one or more of these: title, tagline (the short description), genre, controls, description, model, services. For example --form-string "tagline=..."

D. Make the images and video.
   1. Run the game in a browser, play it and capture real gameplay, not the menu:
      - a 16:9 cover, 1280x720 or larger, JPG, PNG or WebP
      - 4 to 6 screenshots in the same format, each showing something different
      - a 10 to 30 second gameplay video, 16:9, MP4 (H.264) or WebM, best under 20 MB so it starts fast. It plays without sound.
   2. Look at every image. Drop the ones that are blurry, empty or show an error.
   3. Send the files one by one. type is cover, screenshot or video.

curl -sS -X POST ${origin}/publish/media \\
  -H "Authorization: Bearer ${code}" \\
  -F "type=screenshot" \\
  -F "file=@shot-1.jpg"

   Add -F "replace=yes" to the first screenshot if the page already has some.
   A file over 4 MB? Get a link first: curl -sS -X POST ${origin}/publish/file -H "Authorization: Bearer ${code}" --form-string "name=video.mp4". Send the file as the answer explains, then use --form-string "upload=..." instead of the file line.

When you're done, open the page and check that everything is right.`;

/** On a game's Edit page: everything an agent needs to change that game. */
export function MediaSnippet({ origin, code, slug, title }: { origin: string; code: string; slug: string; title: string }) {
  const [done, setDone] = useState(false);
  const text = update(title, origin, code, slug);
  return (
    <section id="media" className="snippet">
      <h2>Let your AI update it</h2>
      <p>Paste this where you made the game. Your AI can send a new version, change the text or the address, and make screenshots and a video. It asks you first.</p>
      <div className="row"><button type="button" className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true))}><Copy weight="fill" aria-hidden />{done ? "Copied" : "Copy snippet"}</button></div>
      <details className="inline-form"><summary>See the snippet</summary><pre className="code">{text}</pre></details>
      <p className="small">For agents that can reach the internet, such as Claude Code, Codex and Cursor. It works for 24 hours and only for this game. Keep it to yourself, because it changes the game in your name.</p>
    </section>
  );
}
