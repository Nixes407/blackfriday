// Check the JPEG payloads in the built dossier, not the files in screenshots/.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dossierPath = process.argv[2] ?? (process.env.MAKEFUN_OUTPUT_DIR
  ? join(process.env.MAKEFUN_OUTPUT_DIR, 'dossier.json')
  : new URL('../out/dossier.json', import.meta.url));
const maxBytes = 256 * 1024;

try {
  const { images } = JSON.parse(readFileSync(dossierPath, 'utf8'));
  const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));
  assert(Array.isArray(images), 'dossier has no images array');
  assert.equal(images.length, 4, 'dossier must contain exactly four images');
  assert.deepEqual(images.map(({ name }) => name).sort(), shots.map(({ file }) => file).sort(),
    'dossier must contain each expected screenshot exactly once');

  for (const { file, viewport: { width, height } } of shots) {
    const { media_type, base64 } = images.find(({ name }) => name === file);
    assert.equal(media_type, 'image/jpeg', `${file}: expected image/jpeg`);
    assert(typeof base64 === 'string', `${file}: missing base64 payload`);
    const bytes = Buffer.from(base64, 'base64');
    assert(bytes.length > 0 && bytes.toString('base64') === base64, `${file}: invalid base64 payload`);
    assert(bytes.length < maxBytes, `${file}: ${bytes.length} bytes is not under ${maxBytes}`);

    // Decode the whole image with warnings treated as errors; header-only checks miss truncated scans.
    const result = spawnSync('magick', ['-regard-warnings', 'jpeg:-', '-format', '%w %h', 'info:'], {
      input: bytes, encoding: 'utf8',
    });
    if (result.error) throw new Error(`could not run ImageMagick (magick): ${result.error.message}`);
    assert(result.status === 0 && !result.stderr.trim(), `${file}: invalid JPEG: ${result.stderr.trim()}`);
    assert.equal(result.stdout.trim(), `${width} ${height}`, `${file}: unexpected JPEG dimensions`);
    console.log(`${file}: ${bytes.length} bytes, ${width}×${height} JPEG`);
  }
  console.log('Verified all four dossier images.');
} catch (error) {
  console.error(`Dossier verification failed: ${error.message}`);
  process.exitCode = 1;
}
