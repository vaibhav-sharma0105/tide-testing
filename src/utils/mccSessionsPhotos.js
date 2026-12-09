import manifest from '../data/mcc-sessions-photos.json'
import { imgSrc } from './imgSrc'

// A Past MCC Session's self-hosted photo (written by scripts/sync-mcc-sessions.js; photo id = the
// session id): { src, width, height } or null.
export function getSessionPhoto(id) {
  const e = manifest[id]
  if (!e?.thumb) return null
  return { src: imgSrc(e.thumb), width: Number(e.width) || undefined, height: Number(e.height) || undefined }
}
