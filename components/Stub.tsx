/**
 * Stub — fliq's ticket-stub character. A cinema ticket with a face.
 * Drawn on a 120×96 grid with one stroke weight so every expression feels like the same character.
 */

export type Mood =
  | "neutral" | "happy" | "determined" | "dizzy" | "scared" | "love" | "tense" | "wonder"
  | "wink" | "nerd" | "teary" | "sleepy" | "searching" | "offline" | "popcorn";

const INK = "#0B0B0D";

function Face({ mood }: { mood: Mood }) {
  const eye = (cx: number) => <circle cx={cx} cy={46} r={4.2} fill={INK} />;
  const sw = { stroke: INK, strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

  switch (mood) {
    case "happy":
      return (<g {...sw}><path d="M40 47q5-6 10 0M70 47q5-6 10 0" /><path d="M49 60q11 9 22 0" /></g>);
    case "determined":
      return (<>
        <g {...sw}><path d="M38 38l12 4M82 38l-12 4" /><path d="M51 63h18" /></g>
        {eye(45)}{eye(75)}
      </>);
    case "dizzy":
      return (<g {...sw}>
        <path d="M45 46m-5 0a5 5 0 1 0 5-5a3 3 0 1 0 3 3" />
        <path d="M75 46m-5 0a5 5 0 1 0 5-5a3 3 0 1 0 3 3" />
        <path d="M50 63q5-4 10 0t10 0" />
      </g>);
    case "scared":
      return (<>
        <circle cx={45} cy={46} r={7} fill="#fff" stroke={INK} strokeWidth={3} />
        <circle cx={75} cy={46} r={7} fill="#fff" stroke={INK} strokeWidth={3} />
        <circle cx={45} cy={47} r={2.6} fill={INK} /><circle cx={75} cy={47} r={2.6} fill={INK} />
        <ellipse cx={60} cy={64} rx={4.5} ry={5.5} fill={INK} />
      </>);
    case "love":
      return (<>
        {[45, 75].map((x) => (
          <path key={x} d={`M${x} 52l-6.5-6.5a4 4 0 0 1 6.5-5a4 4 0 0 1 6.5 5z`} fill="#FF3B5C" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        ))}
        <path d="M51 61q9 7 18 0" {...sw} />
      </>);
    case "tense":
      return (<>
        <g {...sw}><path d="M38 40l11 2M82 40l-11 2" /></g>
        <circle cx={48} cy={47} r={4} fill={INK} /><circle cx={78} cy={47} r={4} fill={INK} />
        <rect x={49} y={58} width={22} height={9} rx={3} fill="#fff" stroke={INK} strokeWidth={3} />
        <path d="M56 58v9M64 58v9" stroke={INK} strokeWidth={2} />
      </>);
    case "wonder":
      return (<>
        {[45, 75].map((x) => (
          <path key={x} d={`M${x} 39l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z`} fill="#FFC53D" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        ))}
        <path d="M50 60q10 10 20 0z" fill={INK} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      </>);
    case "wink":
      return (<>
        {eye(45)}
        <g {...sw}><path d="M70 47q5-5 10 0" /><path d="M49 60q11 8 22 0" /></g>
        <path d="M60 64.5q0 7 5 7t5-7" fill="#FF6B81" stroke={INK} strokeWidth={2.4} />
      </>);
    case "nerd":
      return (<>
        <g {...sw}>
          <rect x={36} y={39} width={18} height={14} rx={5} /><rect x={66} y={39} width={18} height={14} rx={5} />
          <path d="M54 45h12" /><path d="M52 63q8 5 16 0" />
        </g>
        <circle cx={45} cy={46} r={2.6} fill={INK} /><circle cx={75} cy={46} r={2.6} fill={INK} />
      </>);
    case "teary":
      return (<>
        <g {...sw}><path d="M40 44q5 4 10 0M70 44q5 4 10 0" /><path d="M51 65q9-6 18 0" /></g>
        <path d="M46 50q-3.5 5 0 7.5q3.5-2.5 0-7.5z" fill="#5AC8FA" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      </>);
    case "sleepy":
      return (<g {...sw}><path d="M40 47h10M70 47h10" /><path d="M55 62h10" />
        <path d="M88 26h7l-7 8h7M98 16h5l-5 6h5" strokeWidth={2.4} /></g>);
    case "searching":
      return (<>
        <circle cx={50} cy={45} r={4.2} fill={INK} /><circle cx={80} cy={45} r={4.2} fill={INK} />
        <path d="M52 62q6-3 14 0" {...sw} />
      </>);
    case "offline":
      return (<g {...sw}><path d="M41 42l8 8M49 42l-8 8M71 42l8 8M79 42l-8 8" /><path d="M51 64q9-5 18 0" /></g>);
    case "popcorn":
      return (<>{eye(45)}{eye(75)}<path d="M50 58q10 12 20 0z" fill={INK} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" /></>);
    default:
      return (<>{eye(45)}{eye(75)}<path d="M51 61q9 6 18 0" {...sw} /></>);
  }
}

export function Stub({
  mood = "neutral",
  color = "#F4F3F1",
  size = 120,
  tilt = 0,
  className,
  title,
}: {
  mood?: Mood;
  color?: string;
  size?: number;
  tilt?: number;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size * 0.8}
      viewBox="0 0 120 96"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined, overflow: "visible" }}
    >
      {/* ticket body with side notches */}
      <path
        d="M14 12h92a6 6 0 0 1 6 6v18a10 10 0 0 0 0 20v22a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V56a10 10 0 0 0 0-20V18a6 6 0 0 1 6-6z"
        fill={color}
        stroke={INK}
        strokeWidth={3.2}
        strokeLinejoin="round"
      />
      {/* perforation */}
      <path d="M96 18v60" stroke={INK} strokeWidth={2.4} strokeDasharray="0.1 6" strokeLinecap="round" opacity={0.55} />
      {/* admit-one serial */}
      <path d="M101 30v36" stroke={INK} strokeWidth={1.6} strokeDasharray="4 3" opacity={0.35} />
      <Face mood={mood} />
      {/* blush */}
      {(mood === "happy" || mood === "love" || mood === "wink") && (
        <>
          <ellipse cx={35} cy={58} rx={5} ry={2.8} fill="#FF3B5C" opacity={0.35} />
          <ellipse cx={85} cy={58} rx={5} ry={2.8} fill="#FF3B5C" opacity={0.35} />
        </>
      )}
    </svg>
  );
}
