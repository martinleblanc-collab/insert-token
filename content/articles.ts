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
    kind: "guide", slug: "3d-racing-game", title: "How we made a 3D racing game with AI", builtIn: true, author: "Martin LeBlanc", date: Date.UTC(2026, 11, 31), next: ["prompts-that-work", "get-ready-to-upload"],
    summary: "What I asked for, what went wrong, and prompts you can reuse.",
    body: `Jet Stream 3000 is an anti-gravity racer that runs in the browser. I described it and Claude wrote the code. It took 83 published versions, and most of the improvements came from playing it and saying what felt wrong. The prompts below are tidied-up versions of how we worked, ready to copy.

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

The models, textures, pictures, film clips, commentator and many of the sound effects were generated with Magnific, and Claude put them into the game. Two rules kept it together:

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
- **Watch the size from day one.** The full game is over 100 MB. Fitting it into 4 MB for Insert Token meant smaller models, fewer sounds and three tracks out of four.`,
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

Uploads can be up to 4 MB. A zip can unpack to at most 30 MB and 300 files. For anything bigger, host the game elsewhere and submit a link.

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
    kind: "blog", slug: "hello", title: "What Insert Token is and how it works", builtIn: true, author: A, date: D,
    summary: "Play games made with AI, rate them and publish your own.",
    body: `Insert Token is a website for games made with AI. Many people now make games by describing them to an AI such as Claude or ChatGPT, but it's hard to get those games seen. Here you can publish them for free, and anyone can find, play and rate them.

## How it works

Games play right on the page. Anyone can play. With a free account you can rate, review and submit your own. A moderator looks at every new game before it's public.

**Prompts are part of the game page.** Makers can share their first prompt. If you like a game, you can see how it began and try something of your own.

**Ratings are simple.** One review per person per game, which you can change later. You can't rate your own game. In the "Top rated" list, games with only a few reviews are pulled toward the middle until more people have weighed in.

**It doesn't matter which AI you used.** Claude, ChatGPT, Gemini, Cursor or any other tool. Games where you did much of the work yourself are welcome too.

## About the first five games

We added five starter games, so there was something to play from day one. Claude wrote them for this site. They're credited that way, with a prompt you can use to make your own version. They start with no ratings, like everyone else's.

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
