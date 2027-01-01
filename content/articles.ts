import type { Post } from "@/lib/posts";

const A = "Insert Token";
const D = Date.UTC(2026, 11, 30);

export const ARTICLES: Post[] = [
  {
    kind: "guide", slug: "your-first-game", title: "How to make your first game with AI", builtIn: true, author: A, date: D,
    summary: "A step-by-step guide with prompts you can copy. You don't need to know how to code.",
    body: `You don't need to know how to code for this. You need an AI chat such as Claude or ChatGPT, a browser, and an idea small enough to finish today.

## 1. Pick a simple idea

Drop. Dodge. Match. Jump. If you can describe what the player does in one word, the AI can build it well and you can tell quickly whether it's fun. "An open-world survival game" has fifty verbs and will come back as fifty half-working things.

## 2. Ask for one HTML file

This is the instruction that saves the most trouble. A single file runs in any browser with nothing to install, and it uploads here as it is.

\`\`\`
Make a one-button browser game in a single HTML file.

The game: a pancake slides side to side above a stack. Tapping drops it.
Any part hanging over the edge is cut off. The game ends when a pancake misses.

Requirements:
- Everything in one file: no build step and no external images or sounds
- Works with touch, mouse and the Space key
- Fills the window and works on a phone held upright
- Shows the score, saves the best score and restarts with one tap
\`\`\`

## 3. Run it

Save the reply as \`game.html\` and open it in your browser. Many chat apps also preview it next to the conversation. If the screen is blank, open the browser console (F12 on most desktop browsers), copy the red text and paste it back to the AI.

## 4. Play ten rounds before you ask for anything

Write down what annoyed you, not what's missing. "The first ten seconds are boring" and "I died and didn't see why" lead to better games than "add power-ups".

## 5. Change one thing at a time

\`\`\`
The first ten drops are too slow. Start 40% faster, and keep the top speed as it is.
Change nothing else.
\`\`\`

Save a copy each time it gets better. When a change breaks the game, go back to the last good copy and ask in a different way.

## 6. Let someone else try it

Hand it over without explaining anything, and watch them play. If they ask what to do, the game needs to explain itself better. This is the most useful test you can run and it takes two minutes.

## 7. Publish it

[Submit it here](/submit). Paste the code, upload the file, and include your first prompt so the next person can learn from it.`,
  },
  {
    kind: "guide", slug: "3d-racing-game", title: "How we made a 3D racing game with AI", builtIn: true, author: "Martin LeBlanc", date: Date.UTC(2026, 11, 31), next: ["prompts-that-work", "get-ready-to-upload"], game: "jet-stream-3000",
    description: "How the browser racer Jet Stream 3000 was made with Claude in 83 versions: what I asked for, what went wrong, and prompts to copy for your own 3D racing game.",
    summary: "What I asked for, what went wrong, and prompts you can reuse.",
    body: `[Jet Stream 3000](/games/jet-stream-3000) is an anti-gravity racer that runs in the browser. I described it and [Claude](https://claude.com) wrote the code. It took 83 published versions, and most of the improvements came from playing it and saying what felt wrong. The prompts below are tidied-up versions of how we worked, ready to copy.

## 1. Get something you can drive

Start with one track, one vehicle and no menus. If steering isn’t fun on a plain road, a better sky won’t save it.

\`\`\`
Make an anti-gravity racing game in three.js that runs in the browser.
One track, one craft, keyboard controls. I steer, use turbo and brake.
No menus yet. It should feel very fast but always readable.
\`\`\`

Publish it straight away and play that version. Every change after this gets tested by playing, not by reading code.

## 2. Say what you feel, not what to code

My best feedback was short and often came with a screenshot. You don’t have to know the cause.

- **“I don’t feel there’s a need to brake on any tracks.”** The craft gripped perfectly at any speed. Now it slides wide if you go in too fast.
- **“The intro movement when starting a race still jumps.”** The camera made hidden cuts. It became one unbroken flight past every craft on the grid.
- **“Maybe right hand steers and left has all weapons?”** Each weapon got its own key, with presets for right- and left-handed players.
- **“It’s very visible it’s a sprite.”** The big explosion had a dark edge. Smoke, sparks and a cleaner picture now hide it.

## 3. Ask for the concept before the pictures

A picture of a dull idea is still a dull idea. For every new track I asked for the concept first and the visuals second:

\`\`\`
Give me five ideas for a new track. For each one: the place, the one thing
you only find on this track, and the moment players will talk about.
Don't make any pictures yet. I'll pick one.
\`\`\`

The ice track has a missing piece of road you must jump. The waterfall track drops straight down a cliff. The city turns upside down and dives under the harbour.

## 4. Send references when words fail

“Make it more realistic” can mean anything. For the desert canyon I sent three photos and asked for the same calm, less saturated colours. If you can’t describe it, find a picture of it and say which part you want.

## 5. Make the art, sound and voices the same way

The models, textures, pictures, film clips, commentator and many of the sound effects were generated with [Magnific](https://www.magnific.com), and Claude put them into the game. Two rules kept it together:

- **Limit the colours.** The race display is only blue, turquoise and purple. Red means danger, so you notice it.
- **Remove what looks generated.** Flat cut-outs, dark edges and empty-looking copies give it away. Ask for them to be found and fixed.

## 6. Let the AI test it

This saved the most time. Claude ran whole races without graphics after each big change, and compared different ways of driving with numbers.

\`\`\`
Run 12 full races without graphics, three difficulty levels on each track.
Tell me if anyone gets stuck, who wins and by how much.
Then compare driving flat out with braking for bends. Which is faster?
\`\`\`

When I said braking felt pointless, that test proved it. The same test showed when it was fixed.

## What I’d do differently

- **Polish later.** I tuned colours on parts that were later rebuilt.
- **Decide the keys early.** I changed them several times, and players have to learn them again each time.
- **Watch the size from day one.** The full game is over 100 MB. Insert Token took up to 4 MB then, and fitting into that meant smaller models, fewer sounds and three tracks out of four.`,
  },
  {
    kind: "guide", slug: "the-second-landing", title: "How The Second Landing was made", builtIn: true, author: A, date: Date.UTC(2026, 11, 31), next: ["your-first-game", "prompts-that-work"], game: "the-second-landing",
    summary: "A 3D real-time strategy game grown over six weeks of daily changes with AI: the working loop, the tools, and the habits that kept a big game from falling apart.",
    body: `- **6 weeks:** 4 November to 16 December
- **815 changes** on 39 days
- **16,000 lines** of game code
- **577** 3D model files
- **298** automatic checks

[The Second Landing](/games/the-second-landing) is a base-building strategy game: harvest biomass, build an army and break the Charter, an AI opponent. Nobody wrote its code by hand. The maker played, described what they saw, and [Claude Code](https://claude.com/product/claude-code) made the changes. The [first-game guide](/guides/your-first-game) still applies: one change at a time, play before you ask. What changes in a big game is that you need habits that stop it from breaking as it grows.

## 1. Start from something that runs

The game moved into its own project from an earlier prototype that already played. Day one went on what every later day depends on: menus, the camera, hosting, accounts, and a loading screen that says what it's loading. It also removed every name and reference borrowed from a famous film series, so the game's world is its own.

Fifteen changes landed that first day, and none of them added a unit. A game you can open, save and share every day is worth more than a feature list.

## 2. Play, then say exactly what you saw

Almost every change began as a note written while playing, often with a screenshot. The notes describe the screen, not the code:

> The way the flame trooper goes left and right looks like he's able to move the full frame back and forth. It's basically particles shooting out, so if he turns, only the newly emitted ones should be affected.

That note says what's wrong and what right looks like. The fix took one change. A note like "the flamethrower looks weird" would have needed three tries.

\`\`\`
[Screenshot attached]
What I see: [the problem, in one or two sentences].
What it should look like: [the result you want].
Change nothing else.
\`\`\`

## 3. Keep two versions: live and next

Adding ?debug=1 to the address opens "the next version" of the game. Every new feature goes in there first, behind its own switch, and players never see it. When the maker has played it and likes it, they say "move to live" and it becomes the normal game. 86 features have gone through a switch like that.

This made it safe to try bold things, like a new enemy AI or an air strike, without breaking the game for everyone playing that day.

\`\`\`
Add [feature] only when the URL has ?debug=1, behind its own switch.
The normal game must not change at all.
When I say "move it to live", remove the switch.
\`\`\`

## 4. Make art in one style, and fix the palette

The 3D models, icons and the Advisor's voice lines came from [Magnific](https://www.magnific.com). 3D models were generated, then cut down to about 8,000 triangles so a battle stays smooth in a browser.

The lesson came the hard way. Generators invent new colours on every run, so the first repainted units didn't match. The fix was a written palette that every unit is snapped to after it's painted: sand armour, a few large panels in the team colour, dark metal. One rule sheet makes every unit look like part of one army.

\`\`\`
Write down our palette in a file: the base colour, the team colour and the metal colour, with hex codes, and where each one goes.
Then check every unit against it and list the ones that don't match.
\`\`\`

## 5. Let checks remember every bug

When a game gets big, fixing one thing quietly breaks another. Here, every fixed bug gets a check that proves it stays fixed. Now 143 checks run the rules without a screen (does a stuck factory ever finish? does the enemy attack?) and 155 more open the game in a browser and look.

They run automatically before any large change goes online. They take time, but they are the reason a game this size still works.

\`\`\`
Fix this bug, then add an automatic check that fails if it ever comes back.
Run all the checks before you say it's done.
\`\`\`

## 6. Give the AI opponent feedback, and read its games

The Charter is two layers. Scripted code handles every second of the fight. A language model is the commander: it gets a short report on the war and picks a strategy. Real games are logged, and reading those logs is how it got better.

The logs show what players only feel. When a player said the enemy did nothing, the logs explained it. In another game, the commander kept asking for a factory that a hidden limit refused, and it was never told why. Now every order gets an answer back, done or refused and why, so the model can change plan.

\`\`\`
Read the logs of the last ten games.
Where did the enemy AI ask for the same thing again and again?
For each one, tell me why it didn't happen, and what the AI was told.
\`\`\`

## 7. Ship small, every day

Each change goes online by itself as soon as it's saved to the project, so players get fixes the same day. A What's New page lists what went live each day in plain words, at most five lines. It tells players the game is alive, and it keeps the maker honest about what actually changed.

## What it adds up to

None of these habits is clever. Notes describe the screen. New things wait in the next version. Art follows one palette. Every bug leaves a check behind. The AI is told when it fails. Together they let one person and an AI keep a large game playable for six weeks of daily changes.

[Play The Second Landing](/games/the-second-landing)`,
  },
  {
    kind: "guide", slug: "what-is-a-vibe-coded-game", title: "What is a vibe coded game?", builtIn: true, author: A, date: Date.UTC(2026, 11, 31), next: ["your-first-game", "where-to-publish"],
    summary: "What the word means, how these games are made, and how to find good ones.",
    description: "A vibe coded game is made by describing it to an AI, which writes the code. What the word means, how it works, what goes wrong and examples to play.",
    body: `A vibe coded game is a game that someone made by describing it to an AI. The AI writes the code. The person plays the result, says what should change, and repeats that until the game is good.

You may also see "AI-made game" or "game made with AI". People mostly mean the same thing.

## Where the word comes from

AI researcher Andrej Karpathy came up with "vibe coding" in February 2025, for a way of programming where you say what you want and leave the code to the AI. Collins Dictionary made it the word of the year for 2025. [Unity's glossary](https://unity.com/en/glossary/vibe-coding) has a short history.

## How one is made

1. You describe a small game to an AI such as Claude, ChatGPT or Gemini.
2. It gives you a file that runs in your browser.
3. You play it and say what feels wrong: too slow, too hard, or "I didn't see what hit me".
4. The AI changes it, and you play again.

The first version often takes minutes. A good one takes much longer, because most of the work is playing and deciding. Two games on this site show the range: [Jet Stream 3000](/guides/3d-racing-game) took 83 published versions, and [The Second Landing](/guides/the-second-landing) took six weeks and 815 changes.

## Is it still your game?

You choose the idea, the rules, the look and when it's done. The AI writes the code. Think of a director who doesn't hold the camera. How much of a game was made by hand differs a lot, so many developers say which AI and which services they used. Here, that's on the game's page.

## What usually goes wrong

- **The idea is too big.** Ten half-working parts are worse than one that works.
- **Nobody else tried it.** The person who made a game already knows what to do. Everyone else doesn't.
- **It looks like other AI games.** The same gradients and fonts come back unless you ask for something else.
- **One change breaks another.** Save a copy each time the game gets better, so you can go back.

The guides on [prompts](/guides/prompts-that-work) and [fixing a broken game](/guides/fix-a-broken-game) help with these.

## How to find good ones

Look for a game that starts quickly, explains itself while you play and has been updated more than once. On Insert Token you can sort by [rating](/games?sort=top) or by [genre](/genres), and there's a [game of the day](/picks). People have to play a game here before they can rate it.

## Make one yourself

You don't need to know how to code. [Your first game](/guides/your-first-game) takes you from an idea to a finished file, with prompts you can copy.`,
  },
  {
    kind: "guide", slug: "where-to-publish", title: "Where to publish a game you made with AI", builtIn: true, author: A, date: Date.UTC(2026, 11, 31), next: ["get-ready-to-upload", "phones-and-touch"],
    summary: "Five places for a browser game, what each one says about AI, and which to pick.",
    description: "Where to publish a browser game made with AI: Insert Token, itch.io, CrazyGames, Poki or your own site. What each says about AI and which to pick.",
    body: `Most games made with AI run in a browser, so you can put them online for free today. Where you should do it depends on what you want: feedback, money or full control. You can often use more than one, but check if a site asks for exclusive rights.

We checked the rules below on 31 December 2026. They change often, so follow the links before you upload.

| Place | Good for | About AI |
| --- | --- | --- |
| **Insert Token** | Players and reviews for games made with AI | Made for it |
| **itch.io** | A page of your own, donations | Allowed, and they ask you to label it |
| **CrazyGames** | Earning from ads | AI tools are fine, clones aren't |
| **Poki** | Polished games | Allowed, if you can show how you made it |
| **Your own site** | Full control | Your rules |

## Insert Token

This is our site, so we're not neutral. The games here are made with AI, so nobody will ask you to defend that. You get a page with screenshots, a video, ratings and reviews. It's free, and you keep all rights. A moderator looks at each new game before it's public.

We host games up to 100 MB, as one HTML file or a zip, for free. A bigger game, or one that needs its own server, goes in as a link to your site. [Submit a game](/submit), or [let your AI do it](/connect).

## itch.io

A home for independent games of every kind. You upload one HTML file or a zip with \`index.html\` in it, up to 500 MB when unpacked. Browser games can take donations. To set a price, you have to offer a download instead.

itch.io asks you to use its AI Disclosure section if the game contains anything made by generative AI, and it may remove mass-produced pages from its lists. Say in the description what you did yourself. Read the [upload guide](https://itch.io/docs/creators/html5) and the [quality rules](https://itch.io/docs/creators/quality-guidelines).

## CrazyGames

A game site that shares its ad money with developers. People test each game before it goes out to a small group of players, and the games that do well can get a full launch. They turn down clones. You don't have to publish only there.

To earn money you add their code to your game, and they pay out once you've earned 100 euros. Their [FAQ](https://docs.crazygames.com/faq/) says AI can help with code, art and sound.

## Poki

Poki is picky. Trying out ideas with AI is fine, but they want to see your own work on top before a game goes further. They may ask which tools you used and to see your prompts, so keep them. They also ask you to remove leftover prompt text and AI watermarks. Read their [page about AI](https://developers.poki.com/guide/content-player-safety).

## Your own site

A single HTML file runs on almost any web host, and many have a free plan. You decide everything and can use a server for accounts or multiplayer. The hard part is getting people to find it, so list it in places where they already look for games.

## Which one to pick

- **You just finished your first game:** Insert Token or itch.io.
- **You want to know if it's good:** somewhere people write reviews, and one friend who hasn't seen it.
- **You want to earn money:** look at CrazyGames, and at Poki when the game is polished.
- **It needs a server:** your own site, with a link from the others.

## Before you upload

- Check that you may use every picture, sound and font. Some AI services limit commercial use or want credit.
- Play it on a phone. [This guide](/guides/phones-and-touch) shows how to add touch controls.
- Take screenshots of real play, not of the menu.
- Write one sentence that says what you do in the game.

[Get your game ready to upload](/guides/get-ready-to-upload) has the full list.`,
  },
  {
    kind: "guide", slug: "prompts-that-work", title: "Write prompts that produce playable games", builtIn: true, author: A, date: D,
    summary: "What to put in the first prompt, and what to say when the result is nearly right.",
    body: `Most disappointing results come from leaving out something the AI then had to guess. Five parts cover nearly everything.

## The five parts

1. **The verb.** What the player does, every second.
2. **How you lose.** Without this, you get a toy instead of a game.
3. **What changes over time.** Faster, narrower, more of them.
4. **Controls for each device.** Say keyboard *and* touch, or you'll usually get only the keyboard.
5. **The format.** One HTML file, no build step.

\`\`\`
Make a [genre] game in a single HTML file.
The player [verb]. They lose when [condition].
It gets harder by [change over time].
Controls: [keyboard keys] on desktop, [taps or buttons] on a phone.
Look: [three or four specific colors, one mood].
Save the best score. Restart in one tap.
\`\`\`

## Describe the feel with numbers

"Make jumping feel better" is a guess. These are instructions:

- Falling is about 1.6 times faster than rising.
- A jump pressed up to 100 ms before landing still counts.
- The player can still jump for 80 ms after walking off a ledge.
- Releasing the button early makes a shorter jump.

## Ask for fairness

Randomly generated levels are often impossible now and then. Say what must always be true, and ask how the code guarantees it:

\`\`\`
There must always be at least one open lane that the player can reach in time.
Explain in one sentence how the code guarantees that.
\`\`\`

## When it's nearly right

- **Quote the symptom.** "When I hit a wall at full speed, I pass through it", not "collisions are broken".
- **Protect what works.** End with "change nothing else".
- **Ask for the cause first.** "What are the three most likely reasons? Don't change the code yet." It stops the AI from patching at random.
- **Start over when it's tangled.** After a long back-and-forth, open a new chat, paste the current file and describe only the next change.

Every game page here has room for the prompt behind it. Read a few from [games you liked](/games).`,
  },
  {
    kind: "guide", slug: "game-stats", title: "See how people play your game", builtIn: true, author: A, date: Date.UTC(2027, 0, 1), next: ["fix-a-broken-game", "get-ready-to-upload"],
    summary: "Play time, errors and the point where players give up, and what to change when you know.",
    description: "Free analytics for browser games: play time, load time, errors and how far players get. Works on Insert Token and with one line on your own site.",
    body: `A rating tells you whether people like your game. Game stats tell you why they stop playing. Every game on Insert Token has them, and they're free.

## What you see

Open your game's page and choose **Stats**. Only you and the site's admins can see it.

- **Play time.** How long people stay, and how many leave within a minute.
- **Loading.** How many people had the game running within three seconds.
- **How far people get.** The share of sessions that reached each step you choose.
- **Errors.** What broke in players' browsers, with a button that copies it for your AI.
- **Visits and plays.** Per day, with the sites people came from.

If we host your game, play time, loading and errors work by themselves. Your own sessions don't count.

## If your game is on your own site

Your stats page has one line to copy into the page that runs your game. It looks like this:

\`\`\`
<script async src="https://www.inserttoken.games/insert-token.js" data-game="your-game"></script>
\`\`\`

It doesn't slow your game down, and it does nothing on localhost. It only accepts numbers from the address your game is listed with.

## Add steps

A step is a moment that shows how far someone got. Add one with a line of code:

\`\`\`
window.insertToken?.event("Level 2 reached");
\`\`\`

Or ask your AI:

\`\`\`
Add game stats to this game. Find the 5 to 10 moments that show how far a player gets,
such as first move, each level and game over. At each one, call
window.insertToken?.event("Short name").
Don't send anything about the player. Change nothing else.
\`\`\`

The same step counts once per session, and a game can have up to 40 a day.

## What to do with the numbers

- **Most people leave within a minute.** The start is the problem. Cut the intro, and let people play right away.
- **Many people stop at the same step.** Play that part yourself. It's usually too hard, or it isn't clear what to do.
- **Loading is slow.** Make images and sounds smaller. See [Get your game ready to upload](/guides/get-ready-to-upload).
- **There are errors.** Fix the one that hit the most people first.

Change one thing, publish, and compare after a few days. With only a handful of players, a single person can move the numbers a lot.

## Let your AI read them

[Connect your AI app](/connect) once, and you can ask: "Look at the stats of my game and suggest what to fix first."

## What we don't collect

We count sessions, not people. There are no cookies and no player ids, and we never see names or what people type. Don't put anything about a player in a step's name.`,
  },
  {
    kind: "guide", slug: "open-source-tools", title: "Don't let AI build your game from scratch", builtIn: true, author: A, date: Date.UTC(2027, 0, 1), next: ["prompts-that-work", "get-ready-to-upload"],
    summary: "Free open source tools for graphics, physics, sound and touch, and a prompt that puts them together.",
    description: "Open source libraries for games made with AI: Three.js, Rapier, Postprocessing, ZzFX and more, with tested file sizes, licences and a prompt to copy.",
    body: `Ask an AI for a racing game and it may write its own physics, camera and glow effects from nothing. That uses up your tokens, and the result is often worse than free code that others have improved for years.

This guide builds on [a list of 20 open source projects](https://x.com/jamesda55049936/status/2138417351460864376) that @jamesda55049936 shared on X. We checked the licences and ran the most useful ones inside a game on Insert Token, so you know what fits.

## Start with these

For a **3D game**:

- **[Three.js](https://github.com/mrdoob/three.js)** draws the 3D world. Most AI tools know it well.
- **[Postprocessing](https://github.com/pmndrs/postprocessing)** adds glow, depth of field and color. It makes the biggest difference for the least work.
- **[Camera Controls](https://github.com/yomotsu/camera-controls)** moves the camera smoothly.

For a **2D game**, use **[LittleJS](https://github.com/KilledByAPixel/LittleJS)**. It's tiny and already has sprites, particles, sound and simple physics.

For **any game**:

- **[ZzFX](https://github.com/KilledByAPixel/ZzFX)** makes shots, jumps and explosions without sound files.
- **[nipplejs](https://github.com/yoannmoinet/nipplejs)** gives phone players a joystick.
- **[Anime.js](https://github.com/juliangarnier/anime)** animates menus and health bars.

## Add these when you need them

- **[Rapier](https://github.com/dimforge/rapier)** handles real physics, such as cars, falling crates and ragdolls. It adds around 4 MB, so skip it if your game only checks whether two things touch.
- **[EZ-Tree](https://github.com/dgreenheck/ez-tree)** makes trees. It also adds around 4 MB, so create the trees first and put only the finished models in your game.
- **[WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse)** builds maps from small patterns. It's written in C#, so ask your AI for a JavaScript version.
- **[Trystero](https://github.com/dmotz/trystero)** connects players without your own server. We haven't tested it with real players here.
- **[Q1K3](https://github.com/phoboslab/q1k3)** is a whole shooter in very little code. Ask your AI to explain how it works.

## Copy this prompt

\`\`\`
Make a jet ski racing game with Three.js, Rapier, Postprocessing and ZzFX.

Waves that move, spray, nitro, a camera that follows the player, AI opponents
and a best lap time. Keyboard on a computer, touch on a phone.

Use these libraries for physics, effects and sound. Don't write your own.
Before you start, read the documentation for the versions you install.
Then tell me which parts you'll write yourself.

When it runs, play it in a browser. Take screenshots, and check the frame rate
and the collisions. Fix what's wrong before you show me.

Build it into one index.html with vite-plugin-singlefile, and put that in a zip.
\`\`\`

Swap the game for your own idea and keep the rest.

## Mind the size

Uploads to Insert Token can be up to 100 MB, but players wait for every megabyte. The four libraries in that prompt come to 4.9 MB as one HTML file, before you've added any game. **As a zip, the same file is 1.8 MB.**

For a game with many pictures, sounds or models, upload a zip with separate files instead of one big HTML file. Browsers then keep the files, and the game starts faster the next time.

## Check the licence

Most projects here use the MIT, Apache or Zlib licence. You can use them in games you sell, as long as you keep their licence text.

**[LYGIA](https://github.com/patriciogonzalezvivo/lygia)**, a popular collection of water and light shaders, is different. It's free only for noncommercial use. If a project has no licence at all, don't use it.

## Let your AI remember this

The [Use proven libraries](/skills/use-libraries) skill has all of this in a form your AI can read: what to pick, what each one weighs and how to package it. Install it once, and your AI checks the list before it writes a physics engine.`,
  },
  {
    kind: "guide", slug: "many-agents-one-game", title: "How to make a game with many AI agents", builtIn: true, author: A, date: Date.UTC(2027, 0, 1), next: ["prompts-that-work", "the-second-landing"],
    summary: "What a developer learned from running more than 30 Grok 5 agents on one game, and how to use it for yours.",
    description: "Lessons and prompts from making a game with more than 30 Grok 5 agents: how to split the work, judge it fairly and keep the game from getting worse.",
    body: `Fatih Arslan made [Ultora](https://x.com/fatih/status/2138746436816666768), a dark fantasy card game, with more than 30 Grok 5 agents working at the same time. It went from a first message to a playable game in under three days. He then [published what worked and what failed](https://github.com/fatih/grok-5-gamedev), with prompts you can copy.

This guide picks out the parts that help most if you're making a browser game. They work with any AI that can run several agents, and most of them help with just one.

## Start with one agent

The first version came from a single agent. Only then did one agent split the game into twelve systems, such as combat, lighting, sound and menus. That took about ten minutes, and it set three things:

- **One folder for each system.** An agent only changes files in its own folder.
- **A small set of agreed events.** Systems talk through those, so agents don't break each other's code.
- **Shared commands** to run the game, test one part and take screenshots.

For a small browser game, three or four agents are plenty: the game itself, the look, the sound, and one that checks the result. If your game is a single file of a few hundred lines, stay with one.

\`\`\`
We are making [game] for the browser. [What the player does, and how it should feel.]
Smallest complete version: [one level].
Look: [style and colors]. Avoid: [what you don't want].

First, build a small base: one folder per system ([game], [look], [sound]), a short list of events they use to talk to each other, and commands to run the game and take screenshots.
Then start one agent per system. Each one:
- changes only its own folder
- improves one thing per round, then stops
- writes what it changed in notes/[system].md
- can turn its change off with a switch
The build step must end in one HTML file.
\`\`\`

## Work in short rounds with one goal

Each round took 30 to 90 minutes and had one goal. Every change sat behind a switch, so the same moment could be captured with and without it. Changes that weren't clearly better were dropped, and the loss was written down so no agent tried it again.

When a big change loses, split it. One of his lost as a set of 11 attacks, but a single attack from that set later won 44 votes to 1.

## Let someone else judge

An agent is generous with its own work. Ask a fresh one that hasn't seen the code being written:

\`\`\`
You are a strict critic. Don't change any files.
Run the game, play [part], and take your own screenshots.
The look and feel we want: [description and a picture].
Already decided, so don't argue with it: [list].
List what's wrong, with a screenshot for each. Then give at most five fixes, most important first.
\`\`\`

Treat the fixes as guesses. In one scene, the fix for a critic's biggest complaint got 1 vote out of 30.

For close calls he used blind votes: at least three fresh agents compare old and new pictures without knowing which is which. The new version had to win more than two thirds of the votes.

## The mistake to learn from

One night, the agents won vote after vote. In the morning the game looked harsh. On the floor of the first fight, contrast between small details had gone up 93%.

Each step had looked like a small win, but agents tend to prefer brighter and sharper pictures, and every vote only compared with the round before. Two habits prevent this:

- **Show the judges a picture you like** and ask which version is closer to it. Don't ask which is better.
- **Compare with where you started** every few rounds, not only with the last version.

Keep your old versions and screenshots, so you have something to go back to.

## Play it yourself

His first build passed every test and ran at 12 frames per second. Tests don't tell you whether a game is smooth or fun. Play every version on the slowest phone you have.

Also watch the number of features. Agents that work in parallel keep adding things, and at one point the game had about thirty systems. He switched many of them off and told the agents to make the core better instead.

## Write your taste down

Keep one file that every agent reads first. Put in what you decided and why, pictures of what you like, and what has already been tried. When you give feedback, pass on your exact words with the screenshot, and ask the agent to change only the thing you named.

## Read the original

The [full repository](https://github.com/fatih/grok-5-gamedev) has all the prompts, with before and after pictures for lighting, effects, animation and combat. You can also [download the Ultora demo](https://github.com/fatih/grok-5-gamedev#try-the-demo) for Mac, Windows and Linux. It's made in Godot and isn't on Insert Token.

*Based on "Making games with Grok 5" by [Fatih Arslan](https://github.com/fatih/grok-5-gamedev), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened the lessons, rewrote the prompts for browser games and added our own advice on team size and phones.*`,
  },
  {
    kind: "guide", slug: "phones-and-touch", title: "Make your game work on phones", builtIn: true, author: A, date: D,
    summary: "The six problems that break games on touch screens, and a prompt that fixes them.",
    body: `A game that only works with a keyboard can't be played on a phone at all. These six problems cause most of the trouble.

## What goes wrong

1. **No touch controls.** Arrow keys don't exist on a phone. Use taps, swipes or on-screen buttons.
2. **The page scrolls or zooms.** Swiping moves the page instead of the player.
3. **Wrong size.** The canvas has a fixed width, so half of it is off the screen.
4. **Blurry graphics.** Phone screens pack in more pixels than the canvas draws.
5. **Buttons under the thumb line.** Important things sit behind the hand that's playing.
6. **Different speed.** The game runs twice as fast on a 120 Hz screen because movement is tied to frames.

## A prompt that fixes all six

\`\`\`
Make this game work well on phones without changing how it plays on desktop:
- Use pointer events, so mouse and touch share the same code
- Prevent scrolling, zooming and text selection while playing
- Resize the canvas to the window and handle rotation
- Scale for devicePixelRatio, capped at 2
- On touch screens, show buttons at least 64 px wide in the bottom corners
- Base all movement on elapsed time, not on frames
\`\`\`

## Sound

Browsers block sound until the player taps. Ask for the audio to start on the first tap, and include a mute button.

## Test it for real

Shrinking the browser window catches size problems only. Submit the game here, open its page on your phone and play with your thumbs. You can replace the file as often as you like, and ratings and reviews stay.`,
  },
  {
    kind: "guide", slug: "get-ready-to-upload", title: "Get your game ready to upload", builtIn: true, author: A, date: D,
    summary: "File types, size limits, and how to export from chat apps and build tools.",
    body: `## Pick the way that fits

| You have | Do this |
| --- | --- |
| Code in a chat | Choose **Paste code** |
| One .html file | Choose **Upload a file** |
| A folder with images and scripts | Zip it with index.html inside and upload the zip |
| A game that's already online | Choose **Link to it** |

Uploads can be up to 100 MB. A zip can unpack to at most 250 MB and 1,000 files. Smaller is still better, because many people leave while a game loads. For anything bigger, host the game elsewhere and submit a link.

## If your AI gave you a React component

Files ending in .jsx or .tsx need a build tool. The quickest fix is to ask for a conversion:

\`\`\`
Turn this into one self-contained HTML file that runs in a browser with no build step.
Use plain JavaScript and canvas instead of React. Keep the gameplay identical.
\`\`\`

## If you used a build tool

Tools like Cursor, Lovable and Bolt usually create a project. Upload the finished build, not the source.

1. Set relative paths. In Vite, that's \`base: "./"\` in \`vite.config\`.
2. Run \`npm run build\`.
3. Zip what's inside the \`dist\` folder.

## What games can and can't do here

Uploaded games run in a sandbox that keeps them apart from players' accounts.

- **Works:** canvas, WebGL, sound, keyboard, touch, full screen, and scripts from public CDNs.
- **Works:** \`localStorage\`, up to 200 KB per game. Saves stay in the player's browser.
- **Doesn't work:** cookies, IndexedDB, pop-ups, and links that leave the page.
- **Games with their own server:** if your game has accounts, shared leaderboards or multiplayer, submit it as a link instead. It then opens on your own site, where everything works.
- **Be careful:** never put an API key in a game. Anyone can read the code.

## Before you submit

- It starts without a long explanation.
- It restarts without reloading the page.
- You played it on a phone, or left the "works on phones" box empty.
- The art, music and names are yours or free to use.`,
  },
  {
    kind: "guide", slug: "fix-a-broken-game", title: "Fix a game that broke", builtIn: true, author: A, date: D,
    summary: "Blank screens, wrong speeds and endless fixes: what to check and what to paste back.",
    body: `## Blank screen

Open the browser console and find the first red line. Later errors are often caused by the first one. Paste it to the AI with the full file.

If there's no error, the reply may have been cut off. Scroll to the end of the file: it should finish with \`</html>\`. If it doesn't, ask the AI to continue from the last line.

## It works for you but not here

- **Files that didn't come along.** An image at \`C:/Users/you/ship.png\` exists only on your computer. Put it in the zip and use a relative path.
- **Paths that start with a slash.** \`/assets/ship.png\` looks in the wrong place. Use \`./assets/ship.png\`.
- **Upper and lower case.** \`Ship.png\` and \`ship.png\` are different files on the web.

## Too fast on some screens

Movement is tied to the screen's refresh rate.

\`\`\`
Movement is tied to frame rate, so the game runs faster on 120 Hz screens.
Multiply all movement by the time since the last frame, in seconds,
and cap that time at 0.033. Keep the speed at 60 Hz exactly as it is now.
\`\`\`

## It slows down after a while

Something is being added and never removed: bullets off the screen, old particles, or an event listener added on every restart.

\`\`\`
The game gets slower the longer I play. List every array that grows during play
and every listener or timer that is created more than once.
Then remove the leaks and change nothing else.
\`\`\`

## Every fix breaks something else

Stop fixing. Go back to your last good copy, start a new chat, and paste only that file and one request. If you have no good copy, ask the AI to list what the game does now, correct the list yourself, and have it rebuild the game from the list.`,
  },
  {
    kind: "blog", slug: "finding-players", title: "Anyone can make a game now. Finding players is the hard part", builtIn: true, author: A, date: Date.UTC(2027, 0, 2),
    summary: "The head of Xbox says discovery is breaking. Steam's numbers for 2026 show why, and what it means if you make games with AI.",
    description: "Xbox CEO Asha Sharma says it's getting harder to find players as AI makes games easier to create. What Steam's 2026 numbers show, and what small developers can do.",
    next: ["small-games-win", "hello"],
    body: `On New Year's Day, Xbox CEO Asha Sharma [wrote on X](https://x.com/asha_shar/status/2139075911681179776) that more games may have been made in December than in all the years before 2026 put together. She gave no numbers, and nobody can really count them. But we think she's right about what comes next: making games gets easier, and getting them played gets harder.

## What the numbers show

Steam is one place where you can count. In 2026 it got [36,144 new games](https://zero1gaming.io/news/steam-36144-game-releases-2026-record), 71% more than the year before. Almost half of them say they used generative AI.

Players didn't follow. New games got [10% of the time people spent on Steam](https://www.talkesport.com/news/steam-replay-2026-new-games-playtime/), down from 14% in 2025. So there are many more new games, sharing a smaller part of people's time.

And that's only Steam. Many games made with AI never get that far. They're a link in a chat or a post that's gone the next day.

## More games is still good news

Sharma expects games for people the industry never reached, and games made for just a few friends. We like that part best. A game your family plays on a Sunday doesn't need a million players to be worth making.

But if you do want strangers to play, someone has to help them find it. She calls it a shared duty to "help great games find their players". That's the reason Insert Token exists.

## What we do about it

- **A person looks at every new game** before it's public.
- **We pick a game of the day by hand**, so a small game can be the first thing people see.
- **Players rate and review games**, and the developer hears about it.
- **Every game gets its own page**, with a link you can share and no install.
- **You can see what happens after someone presses Play**: how long they stay, and where they stop. [See how it works](/guides/game-stats).

We're new and small, so we can't promise you a crowd. We can promise that someone will look at your game.

## What you can do

1. **Make the first ten seconds count.** People have plenty of other games to try. Let them play right away, and explain later.
2. **Show the game moving.** A short video says more than a description.
3. **Find your first five players yourself.** Send the link to people you know, and watch where they get stuck.
4. **Fix the place where most people stop** before you add anything new.
5. **Play other people's games and review them.** It's the kindest way to get noticed.

Making the game used to be the hard part. Now it's getting someone to care about it, and that still takes people.

[Play a game](/games), or [submit yours](/submit).`,
  },
  {
    kind: "blog", slug: "hello", title: "What Insert Token is and how it works", builtIn: true, author: A, date: D,
    summary: "Play games made with AI, rate them and publish your own.",
    body: `Insert Token is a website for games made with AI, also called vibe coded games. Many people now make games by describing them to an AI such as Claude or ChatGPT, but it's hard to get those games seen. Here you can publish them for free, and anyone can find, play and rate them.

## How it works

Games open in a new tab, here or on the developer's own site. Anyone can play. With a free account you can rate, review and submit your own. A moderator looks at every new game before it's public.

**Prompts are part of the game page.** Makers can share their first prompt. If you like a game, you can see how it began and try something of your own.

**Ratings are simple.** One review per person per game, which you can change later. You can't rate your own game. In the "Top rated" list, games with only a few reviews are pulled toward the middle until more people have weighed in.

**It doesn't matter which AI you used.** Claude, ChatGPT, Gemini, Cursor or any other tool. Games where you did much of the work yourself are welcome too.

## Get started

[Play a game](/games), [learn how to make one](/guides) or [submit yours](/submit).`,
  },
  {
    kind: "blog", slug: "small-games-win", title: "Why small games work better", builtIn: true, author: A, date: D - 1000,
    summary: "Three reasons to keep your AI-made game small, and how to do it.",
    body: `Making a game with AI changes what's expensive. Code used to be the slow part. Now a first version takes minutes, and the slow part is finding out whether it's any good.

That favors small games, for three reasons.

**You can judge them.** If a round takes thirty seconds, you can play twenty rounds between changes. You'll feel that the third obstacle comes too soon. In a sprawling game you'd never get back to that spot often enough to notice.

**The AI can hold them.** A game that fits in one file can be read whole before every change. As a project grows, more of it is out of view, and fixes start breaking things nobody mentioned.

**Players finish them.** Someone browsing gives a new game a few seconds. A small game can be fun by then.

## Small doesn't mean thin

Take a game about stacking pancakes. There's one button. The interesting part is a single rule: three perfect drops in a row make the pancake grow back a little. That rule gives you a reason to take risks when you're losing. It costs a few lines of code.

## Try this

Take the game you're working on and remove everything except the part you'd still play. Then add one rule that makes a player hesitate.

If you end up with something, [submit it](/submit).`,
  },
];
