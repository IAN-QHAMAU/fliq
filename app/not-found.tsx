import Link from "next/link";
import { Empty } from "@/components/Empty";

export default function NotFound() {
  return (
    <div className="page" style={{ paddingTop: "calc(var(--nav-h) + 60px)" }}>
      <Empty mood="dizzy" color="#B9A6FF" title="Lost in the edit.">
        <p>That page ended up on the cutting-room floor.</p>
        <Link href="/" className="btn btn-primary">Back home</Link>
      </Empty>
    </div>
  );
}
