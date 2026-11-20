import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { CompressLevel } from '@ordo/shared-types';

const execFileAsync = promisify(execFile);

/**
 * Presets Distiller + JPEGQ.
 * `PassThroughJPEGImages=false` force le ré-encodage (sinon GS laisse les JPEG
 * intacts dès que le DPI « affiché » est sous le seuil → Peu/Moyen/Forte identiques).
 */
export const GS_COMPRESS_LEVELS: Record<
  CompressLevel,
  { pdfSettings: '/printer' | '/ebook' | '/screen'; jpegq: number; dpi: number }
> = {
  peu: { pdfSettings: '/printer', jpegq: 85, dpi: 300 },
  moyen: { pdfSettings: '/ebook', jpegq: 70, dpi: 150 },
  beaucoup: { pdfSettings: '/screen', jpegq: 50, dpi: 72 },
};

const DEFAULT_TIMEOUT_MS = 120_000;

let availabilityCache: boolean | null = null;

export function ghostscriptBin(): string {
  return process.env.GHOSTSCRIPT_BIN?.trim() || 'gs';
}

/** Pour les tests : invalide le cache de présence de `gs`. */
export function resetGhostscriptAvailabilityCache(): void {
  availabilityCache = null;
}

/**
 * `ORDO_COMPRESS_ENGINE=images` force le secours Node.
 * `ORDO_COMPRESS_ENGINE=ghostscript` force d’essayer GS (échec si absent).
 */
export async function isGhostscriptAvailable(): Promise<boolean> {
  const forced = process.env.ORDO_COMPRESS_ENGINE?.trim().toLowerCase();
  if (forced === 'images') return false;
  if (forced === 'ghostscript') return true;
  if (availabilityCache != null) return availabilityCache;
  try {
    await execFileAsync(ghostscriptBin(), ['-v'], {
      timeout: 5_000,
      maxBuffer: 64 * 1024,
    });
    availabilityCache = true;
  } catch {
    availabilityCache = false;
  }
  return availabilityCache;
}

/** Args `gs` stables (pas d’entrée utilisateur interpolée hors chemins temp). */
export function buildGhostscriptArgs(
  level: CompressLevel,
  inputPath: string,
  outputPath: string,
): string[] {
  const { pdfSettings, jpegq, dpi } = GS_COMPRESS_LEVELS[level];
  return [
    '-dSAFER',
    '-dNOPAUSE',
    '-dBATCH',
    '-sDEVICE=pdfwrite',
    '-dCompatibilityLevel=1.4',
    // Base Distiller (écart net printer / ebook / screen).
    `-dPDFSETTINGS=${pdfSettings}`,
    // Puis surcharges explicites (après PDFSETTINGS).
    '-dDetectDuplicateImages=true',
    '-dCompressFonts=true',
    '-dSubsetFonts=true',
    '-dPassThroughJPEGImages=false',
    '-dEncodeColorImages=true',
    '-dEncodeGrayImages=true',
    '-dAutoFilterColorImages=false',
    '-dAutoFilterGrayImages=false',
    '-dColorImageFilter=/DCTEncode',
    '-dGrayImageFilter=/DCTEncode',
    `-dJPEGQ=${jpegq}`,
    '-dDownsampleColorImages=true',
    '-dDownsampleGrayImages=true',
    '-dDownsampleMonoImages=true',
    '-dColorImageDownsampleType=/Bicubic',
    '-dGrayImageDownsampleType=/Bicubic',
    '-dMonoImageDownsampleType=/Bicubic',
    `-dColorImageResolution=${dpi}`,
    `-dGrayImageResolution=${dpi}`,
    `-dMonoImageResolution=${dpi}`,
    // Downsample dès que le DPI image dépasse la cible (pas 1.5× par défaut).
    '-dColorImageDownsampleThreshold=1.0',
    '-dGrayImageDownsampleThreshold=1.0',
    '-dMonoImageDownsampleThreshold=1.0',
    `-sOutputFile=${outputPath}`,
    inputPath,
  ];
}

/**
 * Adapter Ghostscript — downsample images + recompress.
 * À remplacer en SaaS sans toucher au seam `compressPdf`.
 */
export async function compressWithGhostscript(
  pdfBytes: Buffer,
  level: CompressLevel,
  options?: { timeoutMs?: number },
): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), 'ordo-gs-'));
  const inputPath = join(dir, 'in.pdf');
  const outputPath = join(dir, 'out.pdf');
  try {
    await writeFile(inputPath, pdfBytes);
    const args = buildGhostscriptArgs(level, inputPath, outputPath);
    try {
      await execFileAsync(ghostscriptBin(), args, {
        timeout: options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        maxBuffer: 2 * 1024 * 1024,
      });
    } catch (error) {
      const err = error as {
        stderr?: Buffer | string;
        message?: string;
      };
      const detail =
        typeof err.stderr === 'string'
          ? err.stderr
          : Buffer.isBuffer(err.stderr)
            ? err.stderr.toString('utf8')
            : (err.message ?? 'ghostscript failed');
      throw new Error(`ghostscript: ${detail.slice(0, 400)}`);
    }
    const out = await readFile(outputPath);
    if (out.length < 8 || out.subarray(0, 4).toString('latin1') !== '%PDF') {
      throw new Error('ghostscript produced an invalid PDF');
    }
    return out;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
