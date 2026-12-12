import { Stub } from "@/components/Stub";

export default function Loading() {
  return (
    <div className="loading-screen" role="status">
      <div>
        <div className="empty-stub"><Stub mood="popcorn" color="#FFD27A" size={96} /></div>
        <div>Rolling film…</div>
      </div>
    </div>
  );
}
