import type { Genre } from "@/lib/site";

export type GenreInfo = {
  /** Used in "Free ___ made with AI". */
  plural: string;
  about: string;
  /** What makes a good one. Also what to ask your AI for. */
  tips: [string, string][];
  /** A first message for an AI chat. */
  prompt: string;
  /** Slugs in content/library.ts. */
  skills: string[];
};

const FILE = "Put everything in one HTML file: no build step and no external files. Make it work with touch and keyboard.";

export const GENRE_INFO: Record<Genre, GenreInfo> = {
  Arcade: {
    plural: "arcade games", about: "Arcade games are quick to learn and hard to put down. A round takes a minute or two, you chase a score, and you start again right away.",
    tips: [["One rule", "A new player should understand the game from the first five seconds, without reading."], ["Fast restart", "One tap after you lose, and no menu in between."], ["Fair speed", "The game gets harder in small steps, so you always feel it was your own mistake."]],
    prompt: `Make an arcade game where a ball bounces between two walls and I tap to change its direction.\nCoins and spikes appear on the walls. Every tenth coin makes the ball a little faster.\nShow the score, save the best score and restart with one tap.\n${FILE}`,
    skills: ["game-feel", "prototype-fast"],
  },
  Puzzle: {
    plural: "puzzle games", about: "Puzzle games are about finding the answer, not about being fast. The best ones have one clear rule and get a surprising amount out of it.",
    tips: [["Always solvable", "Ask your AI to write a solver and check every level with it before you play."], ["Undo", "Let the player take back moves. It makes them try more."], ["One new idea at a time", "Teach each rule with an easy level before you mix it with others."]],
    prompt: `Make a puzzle game on a 6 by 6 grid. I slide colored blocks, and a block keeps moving until it hits something.\nThe goal is to park each block on the square with its color.\nMake 15 levels from easy to hard. Write a solver, use it to check that every level can be solved, and show the lowest number of moves.\nAdd undo and restart.\n${FILE}`,
    skills: ["puzzle", "level-design"],
  },
  Platformer: {
    plural: "platform games", about: "Platform games are about running and jumping, so everything depends on how the jump feels. Get that right on one screen before you build a second.",
    tips: [["Forgiving jumps", "A jump that's pressed a moment too late should still count."], ["Measured gaps", "Work out how far the character can jump and build the levels from that number."], ["Close checkpoints", "Nobody enjoys replaying two minutes to get back to the hard part."]],
    prompt: `Make a platform game with one character who runs and jumps through three short levels.\nA jump still counts if I press it up to 0.1 seconds after leaving an edge. Holding the button longer jumps higher.\nMeasure the longest jump first, and never make a gap wider than 80% of it.\nAdd a checkpoint halfway through each level.\n${FILE}`,
    skills: ["platformer", "game-feel", "level-design"],
  },
  Shooter: {
    plural: "shooting games", about: "Shooting games live on feedback. You need to see and hear that you hit something, and you need a fair warning before something hits you.",
    tips: [["Clear hits", "A flash, a sound and a small push back tell the player that the shot landed."], ["Readable bullets", "Enemy shots need a color that nothing else in the game uses."], ["Different enemies", "Three enemies that act differently beat ten that only look different."]],
    prompt: `Make a space shooter seen from above. I move with the mouse, a finger or WASD, and the ship shoots by itself.\nThree enemies: one flies straight, one circles me, and one stops, warns me with a red line, then shoots.\nMake enemy shots a color that nothing else uses. Add a flash and a sound for every hit.\nWaves get harder every 30 seconds.\n${FILE}`,
    skills: ["fps-shooter", "game-feel", "game-ai"],
  },
  Strategy: {
    plural: "strategy games", about: "Strategy games reward planning. You weigh one good option against another, and a plan you made early pays off or falls apart later.",
    tips: [["Real choices", "If one option is always best, it isn't a choice. Ask your AI to play many rounds and count what wins."], ["Show the numbers", "Let the player see what an action costs and does before they choose it."], ["Short first match", "Ten minutes is enough to learn if your idea works."]],
    prompt: `Make a turn-based strategy game on a small hex map, me against the computer.\nWe each start with one town and earn gold every turn. Three units: one strong up close, one that shoots from a distance and one that's fast.\nShow the expected result before I confirm an attack.\nWhen it works, let the computer play 200 matches against itself and tell me if one unit wins too often.\n${FILE}`,
    skills: ["tower-defense", "ai-behavior-trees-utility-ai", "game-ui-ux"],
  },
  "Real-time strategy": {
    plural: "real-time strategy games", about: "In real-time strategy games you gather resources, build a base and command an army while the opponent does the same. Nothing waits for you.",
    tips: [["Units that find their way", "Movement around buildings and through crowds is the hardest part, so build and test it first."], ["An opponent that plays fair", "It should follow the same rules and costs as you do."], ["Easy to control", "Select a group, give an order and see that it was understood."]],
    prompt: `Make a small real-time strategy game seen from above, me against the computer.\nStart with movement only: 20 units on a map with walls. I drag to select and click to move, and nobody gets stuck.\nStop there and let me test it. After that we add one resource, two buildings and two units.\n${FILE}`,
    skills: ["game-ai", "ai-behavior-trees-utility-ai", "camera-systems"],
  },
  Racing: {
    plural: "racing games", about: "Racing games are about speed and control. A good one makes you brake late, slide through a corner and want one more lap.",
    tips: [["Handling first", "Get steering right on a plain road before you add a track, opponents or scenery."], ["A reason to brake", "If you can go flat out everywhere, corners don't matter."], ["A sense of speed", "Close objects, a wider camera angle and wind sound do more than a higher number."]],
    prompt: `Make a racing game seen from behind the car, with one track that takes about a minute.\nStart with only the car and the road, so I can feel the steering. The car slides wide if I enter a corner too fast.\nAdd a lap timer and a ghost of my best lap.\n${FILE}`,
    skills: ["threejs-gameplay-systems", "camera-systems", "physics-tuning"],
  },
  Simulation: {
    plural: "simulation games", about: "Simulation games let you run something: a plane, a farm, a city or a whole planet. The fun is in learning how it works and what happens when you push it.",
    tips: [["Simple rules, many results", "A few rules that affect each other are more interesting than a long list that doesn't."], ["Show why", "When something goes wrong, the player should be able to find the reason."], ["Safe to experiment", "Let people pause, speed up time and start over."]],
    prompt: `Make a small simulation of a pond with plants, fish and birds.\nPlants grow with light, fish eat plants and birds eat fish. I can add or remove each one and change the weather.\nShow a graph of all three over time, with pause and fast forward.\nRun it for 1,000 days on its own first and make sure that nothing dies out if I don't touch it.\n${FILE}`,
    skills: ["save-systems", "procedural-gen"],
  },
  Adventure: {
    plural: "adventure games", about: "Adventure games are about exploring a place and finding out what happened there. The story moves on when you look closer, talk to someone or make a choice.",
    tips: [["Choices with results", "One choice that changes the ending beats ten that change a sentence."], ["Write the story first", "Agree on places, people and endings with your AI before it writes any code."], ["Never stuck", "Give a hint when the player hasn't found anything new for a while."]],
    prompt: `Help me make a short adventure game about a lighthouse keeper who receives a letter from the future.\nBefore you write code, give me a list of the places, the people, the objects and three endings, and show which choices lead to each ending. Wait for my OK.\nThen build it with text, simple drawn scenes and clickable objects. Save progress automatically.\n${FILE}`,
    skills: ["visual-novel", "dialogue-systems", "rpg"],
  },
  Word: {
    plural: "word games", about: "Word games need nothing more than letters and a good rule. They're small, easy to share and made for a break of five minutes.",
    tips: [["A real word list", "Don't let the AI judge words from memory. Give the game a list to check against."], ["Known words", "Accept rare words as guesses, but never use them as the answer."], ["The same puzzle for everyone", "A daily puzzle gives friends something to compare."]],
    prompt: `Make a daily word game. I get seven letters and make as many words as I can in two minutes. Longer words score more.\nEveryone gets the same letters on the same day.\nUse a word list with common English words that's built into the file, and tell me how large it is.\nShow the words I missed at the end.\n${FILE}`,
    skills: ["puzzle", "game-ui-ux"],
  },
  Idle: {
    plural: "idle games", about: "Idle games keep going while you're away. You make a few choices, leave, and come back to see how far they took you.",
    tips: [["Numbers that keep pace", "Ask your AI to simulate a week of play and draw a graph. Long flat parts are where people quit."], ["Something new", "Unlock a new thing to do, not only a bigger number."], ["Safe saves", "Losing progress ends an idle game for good, so test saving first."]],
    prompt: `Make an idle game about a bakery that starts with one oven.\nI buy ovens, bakers and new recipes. It keeps earning while the game is closed, for up to eight hours.\nSave every ten seconds and let me export my save as text.\nSimulate seven days of play and show me when each upgrade is bought. Fix any wait that's longer than an hour.\n${FILE}`,
    skills: ["save-systems", "game-ui-ux"],
  },
  "Tech demo": {
    plural: "tech demos", about: "Tech demos show off one thing: water, crowds, light, physics or a strange new way to draw a world. There may be no score, but you can always play with it.",
    tips: [["Let people touch it", "Add sliders and something to click, so it's more than a video."], ["Fast on normal computers", "Show the frame rate and lower the detail when it drops."], ["Say what it is", "One sentence about the idea makes people look closer."]],
    prompt: `Make a demo with 20,000 particles that flow like water and move away from my cursor or finger.\nAdd sliders for speed, thickness and color, and show the frame rate.\nUse WebGL. If it runs below 50 frames per second, lower the number of particles by itself.\n${FILE}`,
    skills: ["shader-programming", "threejs-scene-setup", "threejs-debug-profiler"],
  },
  Experimental: {
    plural: "experimental games", about: "Experimental games try something you haven't seen before: an odd control, an unusual rule or a feeling that games rarely go for. AI makes it cheap to find out if a strange idea works.",
    tips: [["One strange thing", "Keep everything else familiar, so people notice the idea."], ["Try it quickly", "Build the smallest version, play it, and throw it away if it isn't interesting."], ["Explain it", "Tell the player what to try first."]],
    prompt: `I want to test a strange idea: a game that only moves while I hold my breath, measured with the microphone.\nMake the smallest version that shows if this is fun: one corridor and three obstacles.\nShow what the microphone hears, let me set the level, and add a key that does the same for people without a microphone.\n${FILE}`,
    skills: ["prototype-fast", "game-docs"],
  },
};
export const genreSlug = (g: string) => g.toLowerCase().replace(/[^a-z]+/g, "-");
export const genreHref = (g: string) => `/genres/${genreSlug(g)}`;
