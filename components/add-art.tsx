/** The picture on the "Add your own game" card: a small platform level with an empty spot for one more game. */
const rows: [string, number, number, number, number][] = [
  ["#270370", 0, 14, 30, 4], ["#270370", 18, 11, 12, 3], ["#270370", 25, 8, 5, 3], ["#6d40f6", 0, 14, 18, 1], ["#6d40f6", 18, 11, 7, 1], ["#6d40f6", 25, 8, 5, 1],
  ["#ff632d", 9, 10, 4, 1], ["#0e022c", 9, 11, 4, 1], ["#ff632d", 13, 6, 4, 1], ["#0e022c", 13, 7, 4, 1],
  // player
  ["#0e022c", 19, 7, 3, 1], ["#00f0f8", 19, 8, 3, 2], ["#0e022c", 21, 8, 1, 1], ["#0e022c", 19, 10, 1, 1], ["#0e022c", 21, 10, 1, 1],
  // flag
  ["#0e022c", 27, 2, 1, 6], ["#f9e600", 24, 2, 3, 2],
];
export function AddArt() {
  const token = (x: number, y: number) => <path key={`${x}-${y}`} d={`M${x} ${y}h1.4l.6.6v1.4h-1.4l-.6-.6z`} fill="#f9e600" />;
  return (
    <svg className="add-art" viewBox="0 0 30 18" shapeRendering="crispEdges" aria-hidden="true">
      {rows.map(([c, x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={c} />)}
      <g shapeRendering="geometricPrecision">{token(10, 7)}<g className="wide">{token(14, 3)}</g>{token(3, 11)}</g>
    </svg>
  );
}
