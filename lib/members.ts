// Making accounts, and the ways into one besides a password: an email address and logins from other sites.
import "server-only";
import { editUser } from "./action-kit";
import { limit, sign, type User } from "./auth";
import { mark } from "./pulse";
import { text } from "./publish";
import { leaveWeekly } from "./weekly";
import { deleteDoc, getDoc, updateDoc, UserError } from "./store";

const RESERVED = ["admin", "house", "moderator", "support", "inserttoken", "insert_token", "staff", "official"];
export function readHandle(form: FormData) {
  const handle = text(form, "handle", 20, "Username").toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) throw new UserError("Usernames are 3 to 20 letters, numbers or underscores.");
  if (RESERVED.includes(handle)) throw new UserError("That username is reserved. Pick another one.");
  return handle;
}
export async function createMember(form: FormData, facts: Partial<User>) {
  const handle = readHandle(form);
  if (form.get("agree") !== "on") throw new UserError("Tick the box to accept the rules.");
  await limit("signup", 8, 60);
  const user = await updateDoc<User>(`users/${handle}`, (cur) => {
    if (cur) throw new UserError("That username is taken. Pick another one.");
    return { handle, name: handle, bio: "", link: "", created: Date.now(), password: "", recovery: "", session: 1, reviewed: [], ...facts };
  });
  await mark(["s"]);
  return user;
}

/* ---------- Email addresses ---------- */

export const cleanEmail = (v: string) => {
  const email = v.trim();
  if (email.length > 200 || !/^[^\s@<>"(),:;\\[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(email)) throw new UserError("That doesn't look like an email address.");
  return email;
};
const mailKey = (email: string) => `mails/${sign(`mail:${email.toLowerCase()}`).slice(0, 32)}`;
export const byEmail = async (email: string) => { const handle = await getDoc<string>(mailKey(email)); return handle ? getDoc<User>(`users/${handle}`) : null; };
/** Saves an address that its owner has confirmed. One address belongs to one account. */
export async function setEmail(handle: string, email: string) {
  await updateDoc<string>(mailKey(email), (cur) => { if (cur && cur !== handle) throw new UserError("Another account already uses that email address."); return handle; });
  const old = (await getDoc<User>(`users/${handle}`))?.email;
  await editUser(handle, ({ newEmail: _, ...u }) => ({ ...u, email }));
  if (old && old.toLowerCase() !== email.toLowerCase()) await deleteDoc(mailKey(old));
}
export async function dropEmail(user: User) {
  if (user.email) { await deleteDoc(mailKey(user.email)); await leaveWeekly(user.email); }
}

/* ---------- Logins from other sites ---------- */

const loginKey = (provider: string, id: string) => `logins/${provider}-${sign(`login:${provider}:${id}`).slice(0, 32)}`;
export const byLogin = (provider: string, id: string) => getDoc<string>(loginKey(provider, id));
export async function addLogin(handle: string, provider: string, login: { id: string; name: string }) {
  await updateDoc<string>(loginKey(provider, login.id), (cur) => { if (cur && cur !== handle) throw new UserError("That account is already connected to someone else here."); return handle; });
  const old = (await getDoc<User>(`users/${handle}`))?.logins?.[provider];
  await editUser(handle, (u) => ({ ...u, logins: { ...u.logins, [provider]: login } }));
  if (old && old.id !== login.id) await deleteDoc(loginKey(provider, old.id));
}
export async function dropLogin(user: User, provider: string) {
  const login = user.logins?.[provider];
  if (!login) return;
  await editUser(user.handle, (u) => {
    const logins = { ...u.logins };
    delete logins[provider];
    if (!u.password && !Object.keys(logins).length) throw new UserError("This is your only way to sign in. Choose a password first.");
    return { ...u, logins };
  });
  await deleteDoc(loginKey(provider, login.id));
}
/** When an account is deleted. */
export async function dropWaysIn(user: User) {
  await dropEmail(user);
  for (const [provider, { id }] of Object.entries(user.logins ?? {})) await deleteDoc(loginKey(provider, id));
}
