import { pageMeta } from "@/lib/seo";
import { emailOn } from "@/lib/email";
import { loginSites } from "@/lib/social";

export const metadata = pageMeta({ title: "Rules and privacy", description: "What you can publish on Insert Token, who owns the games, how reviews are moderated and what we store about you.", path: "/rules" });
export const dynamic = "force-dynamic";
export default function Rules() {
  return (
    <div className="wrap page article"><article className="prose">
      <h1>Rules and privacy</h1>
      <h2>Games</h2>
      <ul>
        <li>A moderator looks at every new game before it&apos;s public. They can approve it, ask for changes or turn it down, and they always tell you why.</li>
        <li>Share only what you made or have the right to share. That includes art, music and characters.</li>
        <li>No malware, crypto mining, tracking, or games that ask for passwords or payment details.</li>
        <li>No sexual content, hate, harassment, or graphic violence. Nothing that harms or sexualizes children, ever.</li>
        <li>Name the AI you used honestly. You keep all rights to your game, and you let this site store and show it until you delete it.</li>
      </ul>
      <h2>Games we add ourselves</h2>
      <ul>
        <li>We sometimes add a game that its developer shared on X. The page says so, names them, and links to the post and to their game. We never copy the game itself.</li>
        <li>The developer can claim the game and take over its page. If they don&apos;t want it here, a report on the game&apos;s page is enough, and we&apos;ll remove it.</li>
        <li>Until it&apos;s claimed we store their name and username on X, and nothing else about them.</li>
      </ul>
      <h2>Remixes</h2>
      <ul>
        <li>When you allow remixes, you let anyone copy your game&apos;s code, change it and publish the result here or elsewhere, as long as they credit you.</li>
        <li>You can stop allowing it at any time. Remixes that already exist stay up.</li>
        <li>A remix must be a real change, with its own name.</li>
      </ul>
      <h2>Skills</h2>
      <ul>
        <li>A skill gives instructions to someone&apos;s AI, so moderators read each one before it&apos;s listed. Read it yourself too before you use it.</li>
        <li>By sharing a skill, you let anyone use and change it.</li>
      </ul>
      <h2>Reviews and comments</h2>
      <ul>
        <li>Talk about the game, not the person.</li>
        <li>One account per person. Don&apos;t trade or buy ratings.</li>
        <li>Play a game before you rate it. A moderator checks ratings that look like they come from the same person.</li>
      </ul>
      <h2>Messages</h2>
      <ul>
        <li>No spam, threats, harassment or sexual messages. Never ask someone for passwords, money or personal details.</li>
        <li>You can block or report anyone from the conversation, or turn messages off in Settings.</li>
      </ul>
      <p>Moderators can hide games, remove reviews and comments, and close accounts that break the rules. Use the report link on any game, review or comment to tell them about a problem.</p>
      <h2>Playing safely</h2>
      <p>Uploaded games are made by members and run separately from your account. Never type a password or personal details into a game.</p>
      <h2>Privacy</h2>
      <ul>
        <li><strong>What we store:</strong> your username, a scrambled version of your password, your profile, games, skills, reviews, comments, saved games, the developers you follow, the last games you played, reports and notifications, and how often each game&apos;s page is visited, how often it&apos;s played and by how many people.{emailOn() ? " Your email address, if you choose to add one." : " We don't ask for your email."}{loginSites().length > 0 && " If you sign in with another site, your id and name there. We never get your password or post for you."}</li>
        <li><strong>Private messages:</strong> only the two of you can open a conversation on the site. Moderators see its last 20 messages if one of you reports it. Messages are stored on our server and aren&apos;t end-to-end encrypted, so the people who run the site could technically reach them.</li>
        {emailOn() && <li><strong>Emails:</strong> we only use your address to sign you in, to reset your password and to send alerts, and you choose which ones in Settings. If you ask for the weekly games email, we keep your address on that list until you stop it. Resend delivers them for us, so it processes the address too.</li>}
        <li><strong>Cookies:</strong> one to keep you signed in, one to remember light or dark if you choose, one to remember that you don&apos;t want to add your email, and one with the last games you played and when, so you can find them again and a play counts once a day. There are no ads on this site.</li>
        <li><strong>Visitor numbers:</strong> we count page views with Vercel Web Analytics. It uses no cookies and doesn&apos;t follow you to other sites. We also count how many people a day visit, play and sign up, and which site, country and kind of device they come from. For that we make a scrambled code from your network address and browser type. It changes every day and is deleted within days.</li>
        <li><strong>Following:</strong> developers hear who follows them. Everyone else only sees how many followers they have.</li>
        <li><strong>Stats for developers:</strong> developers see visits, plays and new players per day, and the names of the sites people came from. They also see how long sessions last, which steps people reach and which errors happen, as counts. They never see who visited or played. Some developers add the same script to their own site. It sets no cookies and has no player ids.</li>
        <li><strong>In your browser:</strong> game saves stay on your device.</li>
        <li><strong>Network addresses:</strong> we keep a scrambled code based on yours. It stops spam for about a day, shows which accounts share a network for 30 days so we can catch fake ratings, and counts a page visit once a day together with your browser type. It also limits how many plays without an account count from one network. Our host, Vercel, also processes addresses to deliver the site.</li>
        <li><strong>Games from makers:</strong> a game may load files from other services, such as code libraries. Those services see your network address, as with any website.</li>
        <li><strong>Connected AI apps:</strong> an app you allow can see, publish, remix and update games as you, and read their reviews and comments. If you&apos;re a moderator, it gets those tools too, and we tell you before you allow it. Change your password to disconnect every app.</li>
        <li><strong>Leaving:</strong> delete your account in Settings, and your games, skills, reviews, comments and conversations go with it.</li>
      </ul>
    </article></div>
  );
}
