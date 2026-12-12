"use client";

import { useRouter } from "next/navigation";
import { updateSettings } from "@/lib/store";
import { REGIONS } from "@/lib/regions";

export function RegionPicker({ value }: { value: string }) {
  const router = useRouter();
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span>Country</span>
      <select
        className="region-select"
        value={value}
        onChange={(e) => {
          updateSettings({ region: e.target.value });
          router.refresh();
        }}
      >
        {REGIONS.map(([code, name]) => (
          <option key={code} value={code}>{name}</option>
        ))}
      </select>
    </label>
  );
}
