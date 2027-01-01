import fs from 'node:fs';
import path from 'node:path';

export function readServerEnv(key) {
  // An explicitly empty process.env value disables .env fallback (used by offline tests).
  if (Object.prototype.hasOwnProperty.call(process.env, key)) return process.env[key] || '';
  for (const rel of ['.env', 'backend/.env']) {
    try {
      const full = path.resolve(process.cwd(), rel);
      if (!fs.existsSync(full)) continue;
      const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
        const idx = trimmed.indexOf('=');
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (k === key && v) return v;
      }
    } catch {
      // Ignore env read errors
    }
  }
  return '';
}
