// Download the verified official macOS signer SDK pair into a new directory.
// Never executes downloads; archives are authenticated before decompression.
import { mkdir, readdir, realpath, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { DARWIN_ARCHIVES } from './runtime-assets.mjs'
import { downloadArchive, extractSelected } from './prepare-windows.mjs'

export async function prepareDarwin(arch, output, { fetcher = fetch } = {}) {
  const archive = DARWIN_ARCHIVES[arch]
  if (!archive) throw new Error('Unsupported macOS architecture: ' + arch)
  if (!output || !path.isAbsolute(output)) throw new Error('Provide a new empty absolute output directory')
  await mkdir(output, { recursive: true })
  if ((await readdir(output)).length) throw new Error('Runtime output directory must be empty')
  const distribution = { ...archive.download, type: 'tgz', files: archive.members }
  const files = extractSelected(await downloadArchive(distribution.url, fetcher), distribution, { hashes: archive.files, pe: false })
  for (const [name, bytes] of files) await writeFile(path.join(output, name), bytes, { flag: 'wx' })
  return output
}

const entry = process.argv[1] && await realpath(process.argv[1]).catch(() => null)
if (entry && import.meta.url === pathToFileURL(entry).href) {
  const [arch, output] = process.argv.slice(2)
  if (!arch || !output) throw new Error('Usage: node scripts/prepare-darwin.mjs arm64|amd64 /absolute/empty/directory')
  console.log(await prepareDarwin(arch, output))
}
