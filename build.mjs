import assert from 'node:assert/strict'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
assert.equal(manifest.name, 'dsh-media-dashboard')
assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
assert.equal(manifest.exports['.'], './dist/index.js')
assert.equal(manifest.exports['./client'], './dist/client.js')

const patch = JSON.parse(await readFile(join(root, 'cordis.patch.yml'), 'utf8'))
assert.ok(Array.isArray(patch) && patch.length > 0)
const ids = new Set()
for (const operation of patch) {
  assert.deepEqual(Object.keys(operation), ['insert'])
  assert.ok(Array.isArray(operation.insert) && operation.insert.length > 0)
  for (const row of operation.insert) {
    assert.ok(row.id.startsWith(`${manifest.name}:`))
    assert.ok(!ids.has(row.id))
    ids.add(row.id)
    assert.equal(row.name, manifest.name)
    assert.notEqual(row.group, true)
  }
}

const files = [
  'index.js',
  'storage.js',
  'prompts.js',
  'llm.js',
  'image-gen.js',
  'rpc.js',
  'client.js',
]

await mkdir(join(root, 'dist'), { recursive: true })
for (const file of files) {
  const srcPath = join(root, 'src', file)
  const distPath = join(root, 'dist', file)
  await copyFile(srcPath, distPath)
  assert.equal(await readFile(distPath, 'utf8'), await readFile(srcPath, 'utf8'))
}

console.log(`Built ${manifest.name}@${manifest.version}`)
