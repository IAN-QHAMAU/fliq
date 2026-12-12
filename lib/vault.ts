"use client";

/**
 * The Vault: full-quality video stored on this device for offline playback.
 *
 * - Video bytes live in the Origin Private File System (OPFS) when the browser
 *   supports writable streams, otherwise as Blobs in IndexedDB.
 * - Metadata (title, size, poster thumbnail…) lives in IndexedDB.
 * Nothing is re-encoded, so playback is exactly the quality of the source file.
 */

export type VaultItem = {
  id: string;
  title: string;
  kind: "file" | "classic";
  size: number;
  type: string;
  addedAt: number;
  duration?: number;
  /** vertical resolution, e.g. 1080 */
  height?: number;
  /** small JPEG data URL captured from the video, or a remote poster URL */
  thumb?: string | null;
  year?: string;
  /** Internet Archive identifier for classics */
  source?: string;
  backend: "opfs" | "idb";
};

const DB_NAME = "fliq-vault";
const META = "meta";
const BLOBS = "blobs";

let dbPromise: Promise<IDBDatabase> | null = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(META)) d.createObjectStore(META, { keyPath: "id" });
        if (!d.objectStoreNames.contains(BLOBS)) d.createObjectStore(BLOBS);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const t = d.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

/* ---------- change notifications ---------- */

const listeners = new Set<() => void>();
export function onVaultChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const emit = () => listeners.forEach((l) => l());

/* ---------- backends ---------- */

async function opfsDir(): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (!navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("vault", { create: true });
    // Probe for streaming-write support (missing in some Safari versions).
    const probe = await dir.getFileHandle(".probe", { create: true });
    if (!("createWritable" in probe)) return null;
    return dir;
  } catch {
    return null;
  }
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Ask the browser not to evict the vault under storage pressure. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function storageEstimate() {
  try {
    const e = await navigator.storage.estimate();
    return { usage: e.usage ?? 0, quota: e.quota ?? 0 };
  } catch {
    return { usage: 0, quota: 0 };
  }
}

/* ---------- public API ---------- */

export const listVault = () => tx<VaultItem[]>(META, "readonly", (s) => s.getAll()).then((xs) => xs.sort((a, b) => b.addedAt - a.addedAt));

export const getVaultItem = (id: string) => tx<VaultItem | undefined>(META, "readonly", (s) => s.get(id));

export async function updateVaultItem(id: string, patch: Partial<VaultItem>) {
  const cur = await getVaultItem(id);
  if (!cur) return;
  await tx(META, "readwrite", (s) => s.put({ ...cur, ...patch }));
  emit();
}

type SaveOpts = Omit<VaultItem, "id" | "addedAt" | "backend" | "size" | "type"> & { id?: string };

/** Save a local File/Blob (e.g. from a file picker) to the vault. */
export async function saveBlob(blob: Blob, meta: SaveOpts, onProgress?: (fraction: number) => void): Promise<VaultItem> {
  const id = meta.id ?? newId();
  const dir = await opfsDir();
  let backend: VaultItem["backend"] = "idb";

  if (dir) {
    const fh = await dir.getFileHandle(id, { create: true });
    const w = await fh.createWritable();
    // Stream in chunks so huge files never sit fully in memory.
    const CHUNK = 8 * 1024 * 1024;
    for (let off = 0; off < blob.size; off += CHUNK) {
      await w.write(blob.slice(off, off + CHUNK));
      onProgress?.(Math.min(1, (off + CHUNK) / blob.size));
    }
    await w.close();
    backend = "opfs";
  } else {
    await tx(BLOBS, "readwrite", (s) => s.put(blob, id));
    onProgress?.(1);
  }

  const item: VaultItem = { ...meta, id, addedAt: Date.now(), size: blob.size, type: blob.type || "video/mp4", backend };
  await tx(META, "readwrite", (s) => s.put(item));
  emit();
  return item;
}

/**
 * Download a remote video straight into the vault, with progress and cancel.
 * Streams to disk when OPFS is available.
 */
export async function downloadToVault(
  url: string,
  meta: SaveOpts,
  { onProgress, signal }: { onProgress?: (loaded: number, total: number) => void; signal?: AbortSignal } = {},
): Promise<VaultItem> {
  const res = await fetch(url, { signal, mode: "cors" });
  if (!res.ok || !res.body) throw new Error(`Download failed (${res.status})`);
  const total = Number(res.headers.get("content-length")) || 0;
  const type = res.headers.get("content-type")?.split(";")[0] || "video/mp4";
  const id = meta.id ?? newId();
  const dir = await opfsDir();
  const reader = res.body.getReader();
  let loaded = 0;

  if (dir) {
    const fh = await dir.getFileHandle(id, { create: true });
    const w = await fh.createWritable();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        await w.write(value);
        loaded += value.byteLength;
        onProgress?.(loaded, total);
      }
      await w.close();
    } catch (e) {
      await w.abort().catch(() => {});
      await dir.removeEntry(id).catch(() => {});
      throw e;
    }
    const item: VaultItem = { ...meta, id, addedAt: Date.now(), size: loaded, type, backend: "opfs" };
    await tx(META, "readwrite", (s) => s.put(item));
    emit();
    return item;
  }

  const chunks: BlobPart[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.(loaded, total);
  }
  return saveBlob(new Blob(chunks, { type }), { ...meta, id });
}

/** Get a playable object URL. Caller must URL.revokeObjectURL when done. */
export async function openVaultItem(id: string): Promise<{ item: VaultItem; url: string } | null> {
  const item = await getVaultItem(id);
  if (!item) return null;
  let blob: Blob | undefined;
  if (item.backend === "opfs") {
    const dir = await opfsDir();
    const fh = await dir?.getFileHandle(id).catch(() => null);
    blob = fh ? await fh.getFile() : undefined;
  } else {
    blob = await tx<Blob | undefined>(BLOBS, "readonly", (s) => s.get(id));
  }
  if (!blob) return null;
  return { item, url: URL.createObjectURL(blob) };
}

/** Hand the original file back to the user (e.g. to copy to another device). */
export async function exportVaultItem(id: string) {
  const opened = await openVaultItem(id);
  if (!opened) return;
  const ext = opened.item.type.includes("webm") ? "webm" : opened.item.type.includes("matroska") ? "mkv" : "mp4";
  const a = document.createElement("a");
  a.href = opened.url;
  a.download = `${opened.item.title.replace(/[^\w\s.-]/g, "").trim() || "video"}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(opened.url), 10_000);
}

export async function removeVaultItem(id: string) {
  const item = await getVaultItem(id);
  if (item?.backend === "opfs") {
    const dir = await opfsDir();
    await dir?.removeEntry(id).catch(() => {});
  } else {
    await tx(BLOBS, "readwrite", (s) => s.delete(id));
  }
  await tx(META, "readwrite", (s) => s.delete(id));
  emit();
}

/** Grab a frame + duration from a video for the library card. */
export function probeVideo(src: string): Promise<{ thumb: string | null; duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.muted = true;
    v.preload = "metadata";
    v.src = src;
    let done = false;
    const finish = (thumb: string | null) => {
      if (done) return;
      done = true;
      resolve({ thumb, duration: Number.isFinite(v.duration) ? v.duration : 0, width: v.videoWidth, height: v.videoHeight });
      v.removeAttribute("src");
      v.load();
    };
    v.onloadedmetadata = () => {
      v.currentTime = Math.min(Math.max(v.duration * 0.1, 1), 120);
    };
    v.onseeked = () => {
      try {
        const c = document.createElement("canvas");
        const w = 480;
        c.width = w;
        c.height = Math.round((w * v.videoHeight) / (v.videoWidth || 16)) || 270;
        c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        finish(c.toDataURL("image/jpeg", 0.78));
      } catch {
        finish(null);
      }
    };
    v.onerror = () => finish(null);
    setTimeout(() => finish(null), 8000);
  });
}

export function formatBytes(n: number) {
  if (!n) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / 1024 ** i).toFixed(i >= 3 ? 2 : i ? 1 : 0)} ${u[i]}`;
}
