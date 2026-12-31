const COLORS = ["#dcd9fd", "#cfe8f7", "#c9eee9", "#f8ddd1", "#ffd2d5", "#fff6b8"];

export function Avatar({ user, size = 40 }: { user: { handle: string; name: string; avatar?: number }; size?: number }) {
  const style = { width: size, height: size };
  // eslint-disable-next-line @next/next/no-img-element
  if (user.avatar) return <img className="avatar" style={style} src={`/a/${user.handle}/${user.avatar}`} alt="" loading="lazy" />;
  const color = COLORS[[...user.handle].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
  return <span className="avatar" style={{ ...style, background: color, fontSize: size * 0.45 }} aria-hidden="true">{[...user.name][0]?.toUpperCase()}</span>;
}
