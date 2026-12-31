import type { ReactNode } from "react";

const hex = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 30); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
const Cake = ({ x, y, w }: { x: number; y: number; w: number }) => <><rect x={x - w / 2} y={y} width={w} height={20} rx={10} fill="#A85A1C" /><rect x={x - w / 2} y={y} width={w} height={13} rx={6.5} fill="#F6BD60" /></>;
const Car = ({ x, y, c }: { x: number; y: number; c: string }) => <><rect x={x - 21} y={y} width={42} height={82} rx={10} fill={c} /><rect x={x - 16} y={y + 19} width={32} height={15} rx={3} fill="#10281E" /><rect x={x - 16} y={y + 60} width={32} height={10} rx={3} fill="#10281E" /></>;
const HEDGES = [2, 5, 9, 12, 16, 17, 20, 25, 27, 30, 33, 38, 41];
const LIT = [0, 2, 3, 5, 6, 9, 10];

/** What each starter game looks like while you play it. Drawn at 320 by 240, shown as the 180 in the middle. */
export const SCENES: Record<string, ReactNode> = {
  "pancake-tower": <>
    <rect width={320} height={240} fill="#7CC6FE" /><rect x={226} y={34} width={76} height={24} rx={12} fill="#fcfcfb" opacity={0.6} /><rect x={-20} y={84} width={84} height={24} rx={12} fill="#fcfcfb" opacity={0.6} />
    <g transform="translate(0 -14)"><rect y={208} width={320} height={60} fill="#F2542D" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={i * 60} y={208} width={30} height={12} fill="#fcfcfb" />)}
    <rect x={72} y={200} width={176} height={12} rx={6} fill="#fcfcfb" />
    {[[160, 132], [162, 126], [157, 118], [160, 112], [164, 104]].map(([x, w], i) => <Cake key={i} x={x} y={180 - i * 20} w={w} />)}<Cake x={204} y={62} w={104} /></g>
  </>,
  "cargo-bike": <>
    <rect width={320} height={240} fill="#3E9B5F" />{[[24, 40], [30, 140], [18, 226], [296, 20], [290, 112], [300, 200]].map(([x, y]) => <g key={y}><circle cx={x} cy={y} r={27} fill="#2C7A48" /><circle cx={x - 5} cy={y - 5} r={17} fill="#57B877" /></g>)}
    <rect x={58} width={204} height={240} fill="#D8DCDD" /><rect x={67} width={186} height={240} fill="#4A5560" />
    {[129, 191].map((x) => [0, 1, 2, 3].map((i) => <rect key={`${x}${i}`} x={x - 2} y={i * 66 + 10} width={4} height={32} fill="#fcfcfb" />))}
    <Car x={98} y={56} c="#FF8FB8" /><Car x={222} y={-18} c="#7CC6FE" />
    {[16, 62].map((y) => <g key={y}><circle cx={160} cy={y} r={11} fill="#A85A1C" /><circle cx={160} cy={y} r={5} fill="none" stroke="#FFE9B8" strokeWidth={2.5} /></g>)}
    <g transform="translate(160 164) rotate(5)"><rect x={-3} y={-42} width={6} height={98} rx={3} fill="#10281E" /><rect x={-19} y={-34} width={38} height={38} rx={4} fill="#8C5A2B" /><rect x={-15} y={-30} width={30} height={30} rx={3} fill="#C98B4B" /><circle cx={-6} cy={-18} r={6} fill="#A85A1C" /><circle cx={7} cy={-12} r={6} fill="#A85A1C" /><rect x={-18} y={9} width={36} height={4} rx={2} fill="#10281E" /><rect x={-14} y={16} width={28} height={20} rx={8} fill="#FFCB1F" /><circle cy={21} r={10} fill="#fcfcfb" /></g>
  </>,
  "fox-in-the-garden": <>
    <rect width={320} height={240} fill="#0E6B4A" />
    {Array.from({ length: 48 }, (_, i) => { const r = Math.floor(i / 8), x = (i % 8) * 46 + (r % 2) * 23 - 4, y = r * 40 + 20; return <g key={i}><polygon points={hex(x, y, 24.5)} fill="#CDEBC5" />{HEDGES.includes(i) && <><circle cx={x - 6} cy={y + 3} r={11} fill="#1E8A5A" /><circle cx={x + 7} cy={y + 4} r={10} fill="#1E8A5A" /><circle cx={x} cy={y - 6} r={11} fill="#1E8A5A" />{i % 3 === 0 && <circle cx={x + 5} cy={y - 5} r={3.5} fill="#FF8FB8" />}</>}</g>; })}
    <g transform="translate(134 100) scale(2.2)"><path d="M-9-10-3-5H3L9-10 8 0 0 9-8 0Z" fill="#F2542D" /><path d="M-7.5 0 0 9 7.5 0 3 1 0 4-3 1Z" fill="#fcfcfb" /><circle cx={-3.4} cy={-1.5} r={1.3} fill="#10281E" /><circle cx={3.4} cy={-1.5} r={1.3} fill="#10281E" /><circle cy={7.2} r={1.7} fill="#10281E" /></g>
  </>,
  lamplighter: <>
    <rect width={320} height={240} fill="#1B2A5C" /><circle cx={287} cy={64} r={16} fill="#fcfcfb" /><rect x={-30} y={120} width={86} height={130} fill="#14204A" /><rect x={262} y={98} width={90} height={150} fill="#14204A" />
    <g transform="translate(0 20)"><rect x={64} y={26} width={192} height={220} fill="#B5472F" /><rect x={58} y={18} width={204} height={12} fill="#7A2B1B" />
    {Array.from({ length: 12 }, (_, i) => { const x = 80 + (i % 4) * 42, y = 46 + Math.floor(i / 4) * 50; return <g key={i}><rect x={x} y={y} width={34} height={38} fill={LIT.includes(i) ? "#FFCB1F" : "#26180F"} stroke="#F4E3C8" strokeWidth={3} /><path d={`M${x + 17} ${y}v38M${x} ${y + 19}h34`} stroke="#F4E3C8" strokeWidth={3} /></g>; })}
    <rect x={146} y={202} width={28} height={40} fill="#1D4D3A" stroke="#F4E3C8" strokeWidth={4} /></g>
  </>,
  "soft-landing": <>
    <rect width={320} height={240} fill="#2A1A4A" />{[[30, 90], [70, 130], [112, 44], [190, 48], [214, 92], [300, 118], [96, 78], [250, 150], [20, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.6} fill="#fcfcfb" />)}
    <circle cx={262} cy={72} r={26} fill="#FF8FB8" /><circle cx={253} cy={66} r={6} fill="#E0709C" /><circle cx={271} cy={81} r={4} fill="#E0709C" />
    <g transform="translate(0 -12)"><path d="M0 176 34 198 62 184 98 208H200L232 178 268 200 296 172 320 188V260H0Z" fill="#8C7BC4" /><rect x={106} y={204} width={88} height={5} fill="#FFCB1F" /></g>
    <g transform="translate(150 118) rotate(-9) scale(8)"><path d="m-.9 1.8.9 4.6.9-4.6Z" fill="#FFCB1F" /><path d="M-1.4 1-2.6 3M1.4 1l1.2 2" stroke="#C9D3E6" strokeWidth={0.6} /><path d="M-1.1 1h2.2v1h-2.2Z" fill="#F2542D" /><path d="M0-3.4Q2.6-1 2 1.4H-2Q-2.6-1 0-3.4Z" fill="#fcfcfb" /><circle cy={-0.6} r={0.9} fill="#7CC6FE" /></g>
  </>,
};
