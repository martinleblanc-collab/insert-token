# Copy

Clarity over cleverness, always. Say what a thing is and what it does, in the words a first-time visitor would use. No wordplay in headings, buttons or menus. Every page should make sense to someone who has never heard of the site.

# Layout and hierarchy

Six rules. When a new page breaks one, change the page, not the rule.

1. **One main thing per page.** Each page has one h1 and one black button in view: the action we most want. Everything else is outlined, or a plain link. Submit a game is the main action of the whole site, so it's always filled in the header.
2. **Four text sizes.** Title 38, heading 20, body 15, small 13. Page titles and section headings are Chakra Petch, everything else is Inter. If two things look equally important, change their order or spacing. Don't add a size.
3. **Black is content, grey is context.** Titles and text are black. Dates, counts and hints are grey. Links in running text are underlined. Links in lists and menus aren't.
4. **White space does the grouping.** 8 inside a part, 16 between related parts, 32 between groups, 72 between sections. The front page is a compact overview: what the site is, one grid of games with tabs, how to publish, then skills, guides and blog. When something feels crowded, take something away. Lines only separate rows in a list.
5. **One grid, one left edge.** Content is 1184 wide on 12 columns. Features split 8 and 4: the game on the left, facts on the right. Reading and forms use one 680 column on the same left edge. Nothing is centered.
6. **Color has a job.** Covers bring most of the color. Violet is the main button, your AI, the page you're on and focus. Lemon marks the game of the day, magenta the game of the month and anything new. Flame marks ratings. Cyan marks the developer. Text on violet is light, on every other color it's dark. Text stays dark amethyst, and a color never fills more than one panel per page. The page is `#fcfaff` and the text `#0e022c`: never pure white or pure black. A cover never repeats the title, because the title is right below it.

## Page order

Every page answers the same questions from top to bottom: where am I (title), what can I do (main action), what's here (content), what's next (related).

| Page | Main thing | Black button |
| --- | --- | --- |
| Front page | The games | Submit a game |
| Browse | The games | Show games |
| Game | The game | Play, then Post review |
| Submit | The form | Publish game |
| Profile | The person | Message |
| Guide or post | The text | None |

## Game cards

Every card shows the same facts in the same order: cover, title, short description, rating and comments, genre and last updated. A game without its own cover gets a drawing for its genre. The starter games show a scene from the game. Game of the day and month are a label on the cover, never a bigger card.

## Who is speaking

Anything the developer writes on their own game gets the cyan Developer badge and a pale cyan panel. Nothing else on the page uses that pair.

## Mono labels

Kode Mono, uppercase, on a black tab. A tab hangs from a black line to name a section, or sits on the top left corner of an image to name its genre. An award (game of the day or month) is a lemon or magenta tag with a medal: on the lower left of a card's picture, above the title on the game page. Never next to the genre tab. Small facts (ratings, dates, counts) use Kode Mono in normal case. Never set sentences or buttons in it. Images have 2px corners.

## Footer

Charcoal, with the logo as large as the page allows. The one loud thing on every page.

## Icons

Phosphor icons (MIT). Solid for things, bold for arrows and actions. Always next to a word, never instead of one, except in the header bell and the menu button.

## Play

Every card and game page has a Play button, and it always opens a new tab. A game on another website says which one, on the button or right above it.

## Motion

Tokens in `app/motion.css`: `--fast` (80 ms) for color and hover, `--base` (140 ms) for things that move or open, `--slow` (200 ms) for the menu panel. Things move only to answer the person: hover, press, open, change page. Reduced motion turns all of it off.

Covers are 16:9 everywhere.

## Hover

Everything you can click changes when you point at it, right away. Cards and rows get a grey background, outlined buttons get a darker line, filled buttons get lighter, text links turn violet.

## Main menu

Three menus: Games, Developers, Community. They share one panel that changes height and slides toward the menu you chose. Hover opens it with a mouse, a click or Enter opens it anywhere, Escape closes it. On phones the same menus stack in one sheet.

## Buttons

| Kind | Class | Use it for |
| --- | --- | --- |
| Main | `btn` | The one action that matters most in this view |
| Outlined | `btn btn-secondary` | Any other action |
| Inverse | `btn btn-inverse` | A second Play button on the same page |
| Danger | `btn btn-danger` | Deleting something for good |
| Text | `link` | Small actions inside a list |

Sizes: `btn-sm` (32 high) in bars and the header, default (36), `btn-lg` (44) for Play. On a tinted panel an outlined button turns solid and loses its line. Labels say what happens: "Publish game", not "Submit". While it works, the label changes ("Publishing") and the button switches off.

Neutral colors and spacing are tokens at the top of `app/globals.css`. The headline font, its sizes and the palette are in `app/brand.css`. Open `/design` to see every part.

## Game page

The page background, no colored stage. Left: the gameplay video or the chosen screenshot, with a row of thumbnails under it. Right: title, rating and one violet Play button. The media shows video and screenshots, never the game itself. The starter games keep theirs in `public/house`.

## Shape
Corners are cut at 45 degrees, top right and bottom left, with every point slightly rounded. It's all in `app/shape.css`: `--cut` is the top right corner, `--cut-b` the bottom left. Set `--b-edge` and `--b-bg` on a button, never `border` or `background`, because the outline is drawn as its own layer.

## Light and dark
Every color token holds both values with `light-dark()`. The site follows the device until someone uses the button in the header, which stores `theme` in a cookie. The footer, the gallery and the shade behind the menu look the same in both, so they set their own `--bg` and `--ink`.

## Logo
One idea: the o in Token is a solid square token with the same two cut corners as the buttons. One color, no symbol next to it. Where the name doesn't fit, use the token alone. It lives in `components/logo.tsx` and `app/icon.svg`.


Saved games use a bookmark: outline when not saved, solid when saved. Play makes one short click sound and nothing else on the site makes sound.
The footer is lemon with dark text and a black button. The "Add your own game" card is periwinkle with a dark button, and the publish panel is dark in both themes, with one violet button and the snippet in color, straight on the panel without a box of its own. Only buttons are violet blocks, so nothing else looks like one. Magenta is only for small marks, never a large area. Menus are indigo with a lemon row under the pointer.
