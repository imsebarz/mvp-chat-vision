const uploadMap = new Map<string, string>();
const UPLOAD_DIR = '/tmp/app-uploads';

async function ensureDir() {
  const fs = await import('fs/promises');
  try { await fs.mkdir(UPLOAD_DIR, { recursive: true }); } catch {}
}

export async function saveUpload(bytes: Uint8Array) {
  await ensureDir();
  const id = crypto.randomUUID();
  const path = `${UPLOAD_DIR}/${id}`;
  const fs = await import('fs/promises');
  await fs.writeFile(path, bytes);
  uploadMap.set(id, path);
  return id;
}

export function consumeUpload(uploadId: string): { bytes: Buffer } | null {
  const path = uploadMap.get(uploadId);
  if (!path) return null;
  const fsSync = require('fs');
  try {
    const bytes = fsSync.readFileSync(path);
    fsSync.unlinkSync(path);
    uploadMap.delete(uploadId);
    return { bytes };
  } catch {
    return null;
  }
}
