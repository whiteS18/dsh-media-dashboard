import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  createMediaStorage,
  expandHomePath,
  sanitizeAsciiSlug,
  sanitizeSlug,
} from '../src/storage.js'

async function withTempStorage(fn) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'dsh-media-storage-'))
  const projectsRoot = path.join(base, 'workspace')
  const defaultBreakdowns = path.join(base, 'breakdowns')
  const skillsExport = path.join(base, 'dsh-skills')
  const storage = createMediaStorage({
    getProjectsRoot: () => projectsRoot,
    getDefaultBreakdownDir: () => defaultBreakdowns,
    getSkillsExportDir: () => skillsExport,
  })
  try {
    await fn({ base, projectsRoot, defaultBreakdowns, skillsExport, storage })
  } finally {
    await rm(base, { recursive: true, force: true })
  }
}

test('expandHomePath and slug sanitizers handle home tilde and unsafe characters', () => {
  assert.equal(expandHomePath('~/docs/breakdowns'), path.join(os.homedir(), 'docs/breakdowns'))
  assert.throws(() => expandHomePath('/tmp/bad\0path'))
  assert.equal(sanitizeSlug('雨夜/侦探:第一集*测试'), '雨夜-侦探-第一集-测试')
  assert.match(sanitizeAsciiSlug('赛博悬疑风格'), /^style-|^skill-/)
  assert.equal(sanitizeAsciiSlug('Neon Noir Style!'), 'neon-noir-style')
})

test('project CRUD, configurable local breakdown save path, and chunked video uploads', async () => {
  await withTempStorage(async ({ base, storage }) => {
    const customBreakdownDir = path.join(base, 'custom-md-output')
    const project = await storage.createProject({
      name: '雨夜短剧',
      genre: '悬疑短剧',
      aspectRatio: '9:16',
      breakdownOutputDir: customBreakdownDir,
    })
    assert.ok(project.id)
    assert.equal(project.resolvedBreakdownDir, customBreakdownDir)

    // Chunked video upload
    const init = await storage.initVideoUpload({
      projectId: project.id,
      fileName: 'sample-clip.mp4',
      mimeType: 'video/mp4',
      totalBytes: 12,
    })
    await storage.appendVideoChunk({ uploadId: init.uploadId, chunkBase64: Buffer.from('hello ').toString('base64') })
    await storage.appendVideoChunk({ uploadId: init.uploadId, chunkBase64: Buffer.from('video!').toString('base64') })
    const done = await storage.completeVideoUpload({ uploadId: init.uploadId })
    assert.equal(done.sizeBytes, 12)
    assert.equal(await readFile(done.filePath, 'utf8'), 'hello video!')

    // Save breakdown markdown to configurable custom path
    const bd = await storage.saveBreakdown({
      projectId: project.id,
      title: '第一集拉片',
      videoName: 'sample-clip.mp4',
      fileName: 'ep01.md',
      content: '# 第一集拉片\n\n| 镜号 | 画面 |\n| --- | --- |\n| S01 | 雨夜街头 |',
    })
    assert.equal(bd.filePath, path.join(customBreakdownDir, 'ep01.md'))
    assert.equal(await readFile(bd.filePath, 'utf8'), bd.content)

    // Override breakdown outputDir per save
    const overrideDir = path.join(base, 'override-md')
    const bd2 = await storage.saveBreakdown({
      projectId: project.id,
      title: '第二集拉片',
      outputDir: overrideDir,
      fileName: 'ep02.md',
      content: '# 第二集',
    })
    assert.equal(bd2.filePath, path.join(overrideDir, 'ep02.md'))
    assert.ok((await stat(bd2.filePath)).isFile())

    const listed = await storage.listBreakdowns(project.id)
    assert.equal(listed.items.length, 2)

    const updatedProject = await storage.updateProject(project.id, { name: '雨夜短剧 S1' })
    assert.equal(updatedProject.name, '雨夜短剧 S1')
    assert.equal(updatedProject.counts.breakdowns, 2)
  })
})

test('skills export to DSH global dir, scripts, storyboards, and assets with path traversal protection', async () => {
  await withTempStorage(async ({ base, skillsExport, storage }) => {
    const project = await storage.createProject({ name: '科幻微电影' })

    // Skill with export to DSH global skills directory
    const skill = await storage.saveSkill({
      projectId: project.id,
      name: 'Cyber Noir Style',
      content: '---\nname: cyber-noir-style\n---\n# Cyber Noir',
      exportToDsh: true,
    })
    assert.equal(skill.exportedPath, path.join(skillsExport, 'cyber-noir-style', 'SKILL.md'))
    assert.ok((await readFile(skill.exportedPath, 'utf8')).includes('# Cyber Noir'))

    // Script & Storyboard
    const script = await storage.saveScript({
      projectId: project.id,
      title: '星港迷雾',
      skillId: skill.id,
      skillName: skill.name,
      content: '# 星港迷雾\n\n## 第一场',
    })
    const sb = await storage.saveStoryboard({
      projectId: project.id,
      title: '星港迷雾分镜',
      scriptId: script.id,
      summary: '共 1 镜',
      shots: [{ shotNumber: 'S01', visualDescription: '霓虹雨夜' }],
      markdown: '| 镜号 |\n| --- |\n| S01 |',
    })
    assert.equal(sb.shotCount, 1)

    // Assets + image saving + safe reading + path traversal block
    const assets = await storage.upsertAssets(project.id, [
      { name: '主角林深 - 三视图', category: 'turnaround', prompt: 'character turnaround sheet' },
    ])
    assert.equal(assets.length, 1)
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const savedImg = await storage.saveGeneratedAssetImages({
      projectId: project.id,
      assetId: assets[0].id,
      images: [{ data: pngBytes, mime: 'image/png' }],
      modelName: 'gpt-image-1',
    })
    assert.equal(savedImg.saved.length, 1)
    const readBack = await storage.readAssetImage(project.id, savedImg.saved[0].filePath)
    assert.equal(readBack.mediaType, 'image/png')
    assert.equal(Buffer.from(readBack.dataBase64, 'base64').equals(pngBytes), true)

    await assert.rejects(
      () => storage.readAssetImage(project.id, path.join(base, 'outside.png')),
      /不允许读取项目资产目录以外的文件/,
    )
  })
})

test('deleteSkill cascades to exported DSH global SKILL.md unless still referenced by another project', async () => {
  await withTempStorage(async ({ skillsExport, storage }) => {
    const p1 = await storage.createProject({ name: '项目A' })
    const p2 = await storage.createProject({ name: '项目B' })

    // Exported skill owned only by p1 -> deleting removes local file, exported SKILL.md, and empty slug folder
    const solo = await storage.saveSkill({
      projectId: p1.id,
      name: 'Solo Film Tone',
      content: '---\nname: solo-film-tone\n---\n# Solo',
      exportToDsh: true,
    })
    assert.ok((await stat(solo.filePath)).isFile())
    assert.ok((await stat(solo.exportedPath)).isFile())

    const delSolo = await storage.deleteSkill(p1.id, solo.id)
    assert.equal(delSolo.deletedId, solo.id)
    assert.equal(delSolo.deletedExportedPath, solo.exportedPath)
    await assert.rejects(() => stat(solo.filePath))
    await assert.rejects(() => stat(solo.exportedPath))
    await assert.rejects(() => stat(path.join(skillsExport, 'solo-film-tone')))

    const afterSolo = await storage.listSkills(p1.id)
    assert.equal(afterSolo.items.length, 0)
    assert.equal(afterSolo.globalItems.length, 0)

    // Exported skill referenced by both p1 and p2 -> deleting in p1 keeps global SKILL.md until p2 deletes it too
    const shared1 = await storage.saveSkill({
      projectId: p1.id,
      name: 'Shared Neon Style',
      content: '---\nname: shared-neon-style\n---\n# Shared 1',
      exportToDsh: true,
    })
    const shared2 = await storage.saveSkill({
      projectId: p2.id,
      name: 'Shared Neon Style',
      content: '---\nname: shared-neon-style\n---\n# Shared 2',
      exportToDsh: true,
    })
    assert.equal(shared1.exportedPath, shared2.exportedPath)

    const del1 = await storage.deleteSkill(p1.id, shared1.id)
    assert.equal(del1.deletedExportedPath, '')
    assert.ok((await stat(shared2.exportedPath)).isFile())

    const del2 = await storage.deleteSkill(p2.id, shared2.id)
    assert.equal(del2.deletedExportedPath, shared2.exportedPath)
    await assert.rejects(() => stat(shared2.exportedPath))
  })
})
