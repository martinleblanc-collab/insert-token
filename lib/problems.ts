/** Why signing in with another site didn't work. */
const TEXT: Record<string, string> = {
  off: "That way of signing in isn't available.", expired: "That took too long, or the page was opened twice. Try again.", stopped: "You stopped before it was done. Try again, or sign in another way.",
  failed: "The other site didn't answer as expected. Try again in a minute.", taken: "That account is already connected to someone else here.", closed: "This account has been closed for breaking the rules.",
};
export const problemText = (p: unknown) => TEXT[String(p)] ?? "Something went wrong. Try again.";
