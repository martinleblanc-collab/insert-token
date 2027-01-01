"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check, Plus } from "@phosphor-icons/react/dist/ssr";
import { setFollow } from "@/app/member-actions";

export function FollowButton({ handle, name, on: start, member, small }: { handle: string; name: string; on: boolean; member: boolean; small?: boolean }) {
  const [on, setOn] = useState(start), [error, setError] = useState("");
  const [pending, run] = useTransition();
  const router = useRouter(), path = usePathname();
  useEffect(() => setOn(start), [start]);
  const flip = () => member ? run(async () => {
    const problem = await setFollow(handle, !on);
    setError(problem ?? "");
    if (!problem) setOn(!on);
  }) : router.push(`/login?next=${encodeURIComponent(path)}`);
  return <><button type="button" className={`btn btn-secondary${small ? " btn-sm" : ""}`} aria-pressed={on} aria-label={`${on ? "Stop following" : "Follow"} ${name}`} title={on ? "You hear about new games. Press to stop" : "Hear about it when they publish a game"} disabled={pending} onClick={flip}>{on ? <Check weight="bold" aria-hidden /> : <Plus weight="bold" aria-hidden />}{on ? "Following" : "Follow"}</button>{error && <span role="alert">{error}</span>}</>;
}
