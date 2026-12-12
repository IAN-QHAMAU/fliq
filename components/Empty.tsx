import { Stub, type Mood } from "./Stub";

export function Empty({ mood = "neutral", title, children, color }: { mood?: Mood; title: string; children?: React.ReactNode; color?: string }) {
  return (
    <div className="empty">
      <div className="empty-stub"><Stub mood={mood} size={120} color={color} tilt={-4} /></div>
      <h3>{title}</h3>
      {children && <div className="empty-body">{children}</div>}
    </div>
  );
}
