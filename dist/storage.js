import crypto from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, stat, unlink, writeFile, appendFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const DEFAULT_PROJECTS_ROOT = '~/dsh-media-workspace'
export const DEFAULT_BREAKDOWN_DIR = '~/dsh-media-workspace/breakdowns'
export const DEFAULT_SKILLS_EXPORT_DIR = '~/.dsh/skills'

export const ASSET_CATEGORIES = Object.freeze([
  'character',
  'turnaround',
  'prop',
  'scene',
  'storyboard',
  'other',
])

const VIDEO_MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.m4v': 'video/x-m4v',
  '.mpeg': 'video/mpeg',
  '.mpg': 'video/mpeg',
}

const IMAGE_EXT_BY_MIME = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const IMAGE_MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

export function expandHomePath(rawPath, fallback = '') {
  const input = typeof rawPath === 'string' && rawPath.trim() ? rawPath.trim() : fallback
  if (!input) return ''
  if (input.includes('\0')) throw new Error('路径包含非法字符。')
  if (input === '~') return os.homedir()
  if (input.startsWith('~/') || input.startsWith('~\\')) {
    return path.resolve(os.homedir(), input.slice(2))
  }
  return path.resolve(input)
}

export function sanitizeSlug(value, fallback = 'item') {
  const raw = String(value ?? '').trim()
  // Preserve CJK characters as well as ASCII letters/digits so Chinese titles stay readable on disk.
  const cleaned = raw
    .replace(/[\\/:*?"<>|\0\r\n]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 72)
  return cleaned || fallback
}

export function sanitizeAsciiSlug(value, fallback = 'skill') {
  const cleaned = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  if (cleaned) return cleaned
  const hash = crypto.createHash('sha1').update(String(value ?? fallback)).digest('hex').slice(0, 8)
  return `${fallback}-${hash}`
}

export function sanitizeFileName(rawName, defaultExt = '.md') {
  const base = path.basename(String(rawName ?? '').trim())
  const stripped = base
    .replace(/[\\/:*?"<>|\0\r\n]+/g, '-')
    .replace(/^\.+/, '')
    .trim()
  if (!stripped) return `untitled-${Date.now()}${defaultExt}`
  if (defaultExt && !path.extname(stripped)) return `${stripped}${defaultExt}`
  return stripped
}

export function guessVideoMimeType(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase()
  return VIDEO_MIME_BY_EXT[ext] || 'video/mp4'
}

export function guessImageMimeType(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase()
  return IMAGE_MIME_BY_EXT[ext] || 'image/png'
}

export function isInsideDirectory(targetPath, dirPath) {
  const resolvedTarget = path.resolve(targetPath)
  const resolvedDir = path.resolve(dirPath)
  return resolvedTarget === resolvedDir || resolvedTarget.startsWith(`${resolvedDir}${path.sep}`)
}

async function writeFileAtomic(filePath, content, encoding = 'utf8') {
  await mkdir(path.dirname(filePath), { recursive: true })
  const tempPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`,
  )
  await writeFile(tempPath, content, encoding === null ? undefined : { encoding })
  try {
    await rename(tempPath, filePath)
  } catch (error) {
    try {
      await writeFile(filePath, content, encoding === null ? undefined : { encoding })
    } finally {
      await unlink(tempPath).catch(() => {})
    }
    if (error?.code && !['EPERM', 'EEXIST', 'ENOTEMPTY', 'EBUSY', 'EXDEV'].includes(error.code)) {
      throw error
    }
  }
}

async function readJsonSafe(filePath, fallback) {
  try {
    const raw = await readFile(filePath, 'utf8')
    return JSON.parse(raw)
  } catch (error) {
    if (error?.code === 'ENOENT') return fallback
    return fallback
  }
}

async function fileExists(filePath) {
  try {
    await stat(filePath)
    return true
  } catch {
    return false
  }
}

function nowIso() {
  return new Date().toISOString()
}

function stampString() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
}

export function createMediaStorage({
  getProjectsRoot = () => expandHomePath(DEFAULT_PROJECTS_ROOT),
  getDefaultBreakdownDir = () => expandHomePath(DEFAULT_BREAKDOWN_DIR),
  getSkillsExportDir = () => expandHomePath(DEFAULT_SKILLS_EXPORT_DIR),
} = {}) {
  const uploads = new Map()

  function resolveRoot() {
    return expandHomePath(getProjectsRoot(), DEFAULT_PROJECTS_ROOT)
  }

  function resolveDefaultBreakdownDir() {
    return expandHomePath(getDefaultBreakdownDir(), DEFAULT_BREAKDOWN_DIR)
  }

  function resolveSkillsExportDir() {
    return expandHomePath(getSkillsExportDir(), DEFAULT_SKILLS_EXPORT_DIR)
  }

  function projectsIndexPath() {
    return path.join(resolveRoot(), 'projects.json')
  }

  async function readProjectsIndex() {
    const data = await readJsonSafe(projectsIndexPath(), { projects: [] })
    return Array.isArray(data?.projects) ? data.projects : []
  }

  async function writeProjectsIndex(projects) {
    await writeFileAtomic(projectsIndexPath(), JSON.stringify({ projects }, null, 2))
  }

  async function resolveProject(projectId) {
    const projects = await readProjectsIndex()
    const found = projects.find((item) => item && item.id === projectId)
    if (!found) {
      const err = new Error('找不到指定项目，请先创建或选择项目。')
      err.code = 'project-not-found'
      throw err
    }
    return found
  }

  function projectDirOf(project) {
    return expandHomePath(project.projectDir, path.join(resolveRoot(), project.slug || project.id))
  }

  function breakdownDirOf(project, explicitDir = '') {
    if (typeof explicitDir === 'string' && explicitDir.trim()) {
      return expandHomePath(explicitDir)
    }
    if (typeof project?.breakdownOutputDir === 'string' && project.breakdownOutputDir.trim()) {
      return expandHomePath(project.breakdownOutputDir)
    }
    const defaultDir = resolveDefaultBreakdownDir()
    return project?.slug ? path.join(defaultDir, project.slug) : defaultDir
  }

  async function summarizeProject(project) {
    const dir = projectDirOf(project)
    const [breakdowns, skills, scripts, storyboards, assetsManifest] = await Promise.all([
      readJsonSafe(path.join(dir, 'breakdowns.json'), { items: [] }),
      readJsonSafe(path.join(dir, 'skills.json'), { items: [] }),
      readJsonSafe(path.join(dir, 'scripts.json'), { items: [] }),
      readJsonSafe(path.join(dir, 'storyboards.json'), { items: [] }),
      readJsonSafe(path.join(dir, 'assets', 'manifest.json'), { items: [] }),
    ])
    const assets = Array.isArray(assetsManifest?.items) ? assetsManifest.items : []
    const generatedAssets = assets.filter((item) => Array.isArray(item.images) && item.images.length > 0).length
    return {
      ...project,
      resolvedProjectDir: dir,
      resolvedBreakdownDir: breakdownDirOf(project),
      counts: {
        breakdowns: Array.isArray(breakdowns?.items) ? breakdowns.items.length : 0,
        skills: Array.isArray(skills?.items) ? skills.items.length : 0,
        scripts: Array.isArray(scripts?.items) ? scripts.items.length : 0,
        storyboards: Array.isArray(storyboards?.items) ? storyboards.items.length : 0,
        assets: assets.length,
        generatedAssets,
      },
    }
  }

  async function listProjects() {
    const projects = await readProjectsIndex()
    const summarized = await Promise.all(projects.map((p) => summarizeProject(p)))
    summarized.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    return {
      projectsRootDir: resolveRoot(),
      defaultBreakdownDir: resolveDefaultBreakdownDir(),
      skillsExportDir: resolveSkillsExportDir(),
      projects: summarized,
    }
  }

  async function createProject(input) {
    const name = String(input?.name ?? '').trim()
    if (!name) {
      const err = new Error('项目名称不能为空。')
      err.code = 'bad-request'
      throw err
    }
    const projects = await readProjectsIndex()
    const id = crypto.randomUUID()
    const baseSlug = sanitizeSlug(name, 'project')
    let slug = baseSlug
    let suffix = 2
    while (projects.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`
    }
    const projectDir = input?.projectDir && String(input.projectDir).trim()
      ? expandHomePath(input.projectDir)
      : path.join(resolveRoot(), slug)
    const breakdownOutputDir = input?.breakdownOutputDir && String(input.breakdownOutputDir).trim()
      ? String(input.breakdownOutputDir).trim()
      : path.join(resolveDefaultBreakdownDir(), slug)

    const timestamp = nowIso()
    const project = {
      id,
      slug,
      name,
      description: String(input?.description ?? '').trim(),
      genre: String(input?.genre ?? '短剧 / 视频创作').trim() || '短剧 / 视频创作',
      aspectRatio: String(input?.aspectRatio ?? '16:9').trim() || '16:9',
      visualStyleNotes: String(input?.visualStyleNotes ?? '').trim(),
      projectDir,
      breakdownOutputDir,
      defaultModels: {
        breakdown: String(input?.defaultModels?.breakdown ?? ''),
        text: String(input?.defaultModels?.text ?? ''),
        image: String(input?.defaultModels?.image ?? ''),
      },
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    await mkdir(projectDir, { recursive: true })
    await mkdir(expandHomePath(breakdownOutputDir), { recursive: true })
    await Promise.all([
      mkdir(path.join(projectDir, 'videos'), { recursive: true }),
      mkdir(path.join(projectDir, 'skills'), { recursive: true }),
      mkdir(path.join(projectDir, 'scripts'), { recursive: true }),
      mkdir(path.join(projectDir, 'storyboards'), { recursive: true }),
      mkdir(path.join(projectDir, 'assets'), { recursive: true }),
    ])
    await writeFileAtomic(path.join(projectDir, 'project.json'), JSON.stringify(project, null, 2))
    await writeProjectsIndex([...projects, project])
    return summarizeProject(project)
  }

  async function updateProject(projectId, patch) {
    const projects = await readProjectsIndex()
    const index = projects.findIndex((p) => p.id === projectId)
    if (index === -1) {
      const err = new Error('找不到指定项目。')
      err.code = 'project-not-found'
      throw err
    }
    const current = projects[index]
    const nextName = patch?.name !== undefined ? String(patch.name).trim() : current.name
    if (!nextName) {
      const err = new Error('项目名称不能为空。')
      err.code = 'bad-request'
      throw err
    }
    const updated = {
      ...current,
      name: nextName,
      description: patch?.description !== undefined ? String(patch.description).trim() : current.description,
      genre: patch?.genre !== undefined ? String(patch.genre).trim() : current.genre,
      aspectRatio: patch?.aspectRatio !== undefined ? String(patch.aspectRatio).trim() : current.aspectRatio,
      visualStyleNotes: patch?.visualStyleNotes !== undefined ? String(patch.visualStyleNotes).trim() : current.visualStyleNotes,
      breakdownOutputDir: patch?.breakdownOutputDir !== undefined
        ? String(patch.breakdownOutputDir).trim()
        : current.breakdownOutputDir,
      defaultModels: {
        breakdown: patch?.defaultModels?.breakdown !== undefined
          ? String(patch.defaultModels.breakdown)
          : (current.defaultModels?.breakdown ?? ''),
        text: patch?.defaultModels?.text !== undefined
          ? String(patch.defaultModels.text)
          : (current.defaultModels?.text ?? ''),
        image: patch?.defaultModels?.image !== undefined
          ? String(patch.defaultModels.image)
          : (current.defaultModels?.image ?? ''),
      },
      updatedAt: nowIso(),
    }
    const dir = projectDirOf(updated)
    await mkdir(dir, { recursive: true })
    if (updated.breakdownOutputDir) {
      await mkdir(expandHomePath(updated.breakdownOutputDir), { recursive: true })
    }
    await writeFileAtomic(path.join(dir, 'project.json'), JSON.stringify(updated, null, 2))
    const nextProjects = [...projects]
    nextProjects[index] = updated
    await writeProjectsIndex(nextProjects)
    return summarizeProject(updated)
  }

  async function deleteProject(projectId, { deleteFiles = false } = {}) {
    const projects = await readProjectsIndex()
    const target = projects.find((p) => p.id === projectId)
    if (!target) {
      const err = new Error('找不到指定项目。')
      err.code = 'project-not-found'
      throw err
    }
    const remaining = projects.filter((p) => p.id !== projectId)
    await writeProjectsIndex(remaining)
    if (deleteFiles) {
      const dir = projectDirOf(target)
      if (isInsideDirectory(dir, resolveRoot()) && dir !== resolveRoot()) {
        await rm(dir, { recursive: true, force: true }).catch(() => {})
      }
    }
    return { deletedId: projectId, remainingCount: remaining.length }
  }

  // ---- Chunked Video Upload ----

  async function initVideoUpload({ projectId, fileName, mimeType = '', totalBytes = 0 }) {
    const project = await resolveProject(projectId)
    const dir = path.join(projectDirOf(project), 'videos')
    await mkdir(dir, { recursive: true })
    const uploadId = crypto.randomUUID()
    const safeName = sanitizeFileName(fileName || 'video.mp4', '.mp4')
    const filePath = path.join(dir, `${stampString()}_${uploadId.slice(0, 8)}_${safeName}`)
    const resolvedMime = mimeType && mimeType.startsWith('video/') ? mimeType : guessVideoMimeType(safeName)
    await writeFile(filePath, Buffer.alloc(0))
    const record = {
      uploadId,
      projectId,
      fileName: safeName,
      filePath,
      mimeType: resolvedMime,
      totalBytes: Number(totalBytes) || 0,
      receivedBytes: 0,
      completed: false,
      createdAt: nowIso(),
    }
    uploads.set(uploadId, record)
    return { uploadId, fileName: safeName, filePath, mimeType: resolvedMime }
  }

  async function appendVideoChunk({ uploadId, chunkBase64 }) {
    const record = uploads.get(uploadId)
    if (!record || record.completed) {
      const err = new Error('上传会话不存在或已结束，请重新上传视频。')
      err.code = 'bad-request'
      throw err
    }
    const buf = Buffer.from(String(chunkBase64 || ''), 'base64')
    if (buf.length === 0) return { uploadId, receivedBytes: record.receivedBytes }
    await appendFile(record.filePath, buf)
    record.receivedBytes += buf.length
    return { uploadId, receivedBytes: record.receivedBytes }
  }

  async function completeVideoUpload({ uploadId }) {
    const record = uploads.get(uploadId)
    if (!record) {
      const err = new Error('上传会话不存在。')
      err.code = 'bad-request'
      throw err
    }
    record.completed = true
    const info = await stat(record.filePath)
    return {
      uploadId: record.uploadId,
      projectId: record.projectId,
      fileName: record.fileName,
      filePath: record.filePath,
      mimeType: record.mimeType,
      sizeBytes: info.size,
    }
  }

  function getUploadedVideo(uploadId) {
    return uploads.get(uploadId) || null
  }

  async function cancelVideoUpload({ uploadId }) {
    const record = uploads.get(uploadId)
    if (!record) return { cancelled: false }
    uploads.delete(uploadId)
    await unlink(record.filePath).catch(() => {})
    return { cancelled: true }
  }

  // ---- Breakdowns (Step 3) ----

  async function listBreakdowns(projectId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const index = await readJsonSafe(path.join(dir, 'breakdowns.json'), { items: [] })
    const rawItems = Array.isArray(index?.items) ? index.items : []
    const items = await Promise.all(rawItems.map(async (item) => {
      let content = item.content || ''
      let exists = false
      if (item.filePath) {
        try {
          content = await readFile(item.filePath, 'utf8')
          exists = true
        } catch {
          exists = false
        }
      }
      return { ...item, content, fileExists: exists }
    }))
    items.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
    return {
      projectId,
      defaultOutputDir: breakdownDirOf(project),
      items,
    }
  }

  async function saveBreakdown({
    projectId,
    id = '',
    title,
    videoName = '',
    videoPath = '',
    preset = 'film',
    modelId = '',
    modelName = '',
    outputDir = '',
    fileName = '',
    content,
  }) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const indexPath = path.join(dir, 'breakdowns.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? [...index.items] : []

    const text = String(content ?? '')
    const cleanTitle = String(title ?? '').trim() || sanitizeSlug(videoName, '视频拉片')
    const targetDir = breakdownDirOf(project, outputDir)
    await mkdir(targetDir, { recursive: true })

    let existingIdx = id ? items.findIndex((item) => item.id === id) : -1
    const timestamp = nowIso()

    let filePath
    if (existingIdx >= 0 && !outputDir && !fileName && items[existingIdx].filePath) {
      filePath = items[existingIdx].filePath
    } else {
      const defaultName = `${stampString()}_${sanitizeSlug(cleanTitle, 'breakdown')}.md`
      const safeName = sanitizeFileName(fileName || defaultName, '.md')
      filePath = path.join(targetDir, safeName)
      if (!isInsideDirectory(filePath, targetDir)) {
        const err = new Error('保存文件名不安全。')
        err.code = 'bad-request'
        throw err
      }
    }

    await writeFileAtomic(filePath, text, 'utf8')
    const sizeBytes = Buffer.byteLength(text, 'utf8')

    if (existingIdx >= 0) {
      const updated = {
        ...items[existingIdx],
        title: cleanTitle,
        videoName: videoName || items[existingIdx].videoName || '',
        videoPath: videoPath || items[existingIdx].videoPath || '',
        preset: preset || items[existingIdx].preset || 'film',
        modelId: modelId || items[existingIdx].modelId || '',
        modelName: modelName || items[existingIdx].modelName || '',
        outputDir: path.dirname(filePath),
        filePath,
        sizeBytes,
        updatedAt: timestamp,
      }
      items[existingIdx] = updated
      await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
      return { ...updated, content: text, fileExists: true }
    }

    const record = {
      id: id || crypto.randomUUID(),
      projectId,
      title: cleanTitle,
      videoName: String(videoName || ''),
      videoPath: String(videoPath || ''),
      preset: String(preset || 'film'),
      modelId: String(modelId || ''),
      modelName: String(modelName || ''),
      outputDir: path.dirname(filePath),
      filePath,
      sizeBytes,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    items.unshift(record)
    await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
    return { ...record, content: text, fileExists: true }
  }

  async function deleteBreakdown(projectId, breakdownId, { deleteFile = false } = {}) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const indexPath = path.join(dir, 'breakdowns.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? index.items : []
    const target = items.find((item) => item.id === breakdownId)
    if (!target) {
      const err = new Error('找不到该拉片文档。')
      err.code = 'not-found'
      throw err
    }
    const next = items.filter((item) => item.id !== breakdownId)
    await writeFileAtomic(indexPath, JSON.stringify({ items: next }, null, 2))
    if (deleteFile && target.filePath) {
      await unlink(target.filePath).catch(() => {})
    }
    return { deletedId: breakdownId }
  }

  // ---- Style Skills (Step 4) ----

  async function scanExportedGlobalSkills() {
    const exportRoot = resolveSkillsExportDir()
    const results = []
    let entries = []
    try {
      entries = await readdir(exportRoot, { withFileTypes: true })
    } catch {
      return []
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const skillFile = path.join(exportRoot, entry.name, 'SKILL.md')
      if (!(await fileExists(skillFile))) continue
      try {
        const content = await readFile(skillFile, 'utf8')
        const info = await stat(skillFile)
        const nameMatch = content.match(/^title:\s*(.+)$/m) || content.match(/^name:\s*(.+)$/m)
        results.push({
          id: `global:${entry.name}`,
          slug: entry.name,
          name: (nameMatch ? nameMatch[1].trim().replace(/^['"]|['"]$/g, '') : entry.name),
          scope: 'global',
          filePath: skillFile,
          exportedPath: skillFile,
          content,
          sourceTitles: [],
          updatedAt: info.mtime.toISOString(),
          createdAt: info.birthtime.toISOString(),
        })
      } catch {
        // Ignore unreadable entries.
      }
    }
    return results
  }

  async function listSkills(projectId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const index = await readJsonSafe(path.join(dir, 'skills.json'), { items: [] })
    const rawItems = Array.isArray(index?.items) ? index.items : []
    const projectItems = await Promise.all(rawItems.map(async (item) => {
      let content = ''
      if (item.filePath) {
        try { content = await readFile(item.filePath, 'utf8') } catch { content = '' }
      }
      return { ...item, scope: 'project', content }
    }))
    projectItems.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))

    const globalSkills = await scanExportedGlobalSkills()
    const projectExportPaths = new Set(projectItems.map((item) => item.exportedPath).filter(Boolean))
    const externalGlobalSkills = globalSkills.filter((item) => !projectExportPaths.has(item.filePath))

    return {
      projectId,
      skillsExportDir: resolveSkillsExportDir(),
      items: projectItems,
      globalItems: externalGlobalSkills,
    }
  }

  async function saveSkill({
    projectId,
    id = '',
    name,
    description = '',
    focus = '',
    modelId = '',
    modelName = '',
    sourceTitles = [],
    content,
    exportToDsh = false,
  }) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const skillsDir = path.join(dir, 'skills')
    await mkdir(skillsDir, { recursive: true })
    const indexPath = path.join(dir, 'skills.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? [...index.items] : []

    const cleanName = String(name ?? '').trim() || `风格Skill-${stampString()}`
    const slug = sanitizeAsciiSlug(cleanName, 'style-skill')
    const text = String(content ?? '')
    const timestamp = nowIso()

    const existingIdx = id ? items.findIndex((item) => item.id === id) : -1
    const filePath = existingIdx >= 0 && items[existingIdx].filePath
      ? items[existingIdx].filePath
      : path.join(skillsDir, `${sanitizeSlug(cleanName, 'skill')}-${Date.now().toString(36)}.md`)

    await writeFileAtomic(filePath, text, 'utf8')

    let exportedPath = existingIdx >= 0 ? (items[existingIdx].exportedPath || '') : ''
    if (exportToDsh) {
      const exportRoot = resolveSkillsExportDir()
      const exportDir = path.join(exportRoot, slug)
      await mkdir(exportDir, { recursive: true })
      exportedPath = path.join(exportDir, 'SKILL.md')
      await writeFileAtomic(exportedPath, text, 'utf8')
    }

    if (existingIdx >= 0) {
      const updated = {
        ...items[existingIdx],
        name: cleanName,
        slug: items[existingIdx].slug || slug,
        description: description || items[existingIdx].description || '',
        focus: focus || items[existingIdx].focus || '',
        modelId: modelId || items[existingIdx].modelId || '',
        modelName: modelName || items[existingIdx].modelName || '',
        sourceTitles: Array.isArray(sourceTitles) && sourceTitles.length > 0
          ? sourceTitles
          : (items[existingIdx].sourceTitles || []),
        filePath,
        exportedPath,
        updatedAt: timestamp,
      }
      items[existingIdx] = updated
      await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
      return { ...updated, scope: 'project', content: text }
    }

    const record = {
      id: id || crypto.randomUUID(),
      projectId,
      name: cleanName,
      slug,
      description: String(description || ''),
      focus: String(focus || ''),
      modelId: String(modelId || ''),
      modelName: String(modelName || ''),
      sourceTitles: Array.isArray(sourceTitles) ? sourceTitles.map(String) : [],
      filePath,
      exportedPath,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    items.unshift(record)
    await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
    return { ...record, scope: 'project', content: text }
  }

  async function getSkillById(projectId, skillId) {
    if (!skillId) return null
    const { items, globalItems } = await listSkills(projectId)
    return items.find((s) => s.id === skillId) || globalItems.find((s) => s.id === skillId) || null
  }

  async function deleteSkill(projectId, skillId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const indexPath = path.join(dir, 'skills.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? index.items : []
    const target = items.find((item) => item.id === skillId)
    if (!target) {
      const err = new Error('找不到该风格 Skill。')
      err.code = 'not-found'
      throw err
    }
    const remaining = items.filter((item) => item.id !== skillId)
    await writeFileAtomic(indexPath, JSON.stringify({ items: remaining }, null, 2))
    if (target.filePath && isInsideDirectory(target.filePath, dir)) {
      await unlink(target.filePath).catch(() => {})
    }
    let deletedExportedPath = ''
    if (target.exportedPath) {
      const exportRoot = resolveSkillsExportDir()
      const resolvedExportPath = path.resolve(target.exportedPath)
      let sharedByOther = remaining.some((item) => item?.exportedPath && path.resolve(item.exportedPath) === resolvedExportPath)
      if (!sharedByOther) {
        const allProjects = await readProjectsIndex()
        for (const otherProject of allProjects) {
          if (!otherProject || otherProject.id === projectId) continue
          const otherIndex = await readJsonSafe(path.join(projectDirOf(otherProject), 'skills.json'), { items: [] })
          const otherItems = Array.isArray(otherIndex?.items) ? otherIndex.items : []
          if (otherItems.some((item) => item?.exportedPath && path.resolve(item.exportedPath) === resolvedExportPath)) {
            sharedByOther = true
            break
          }
        }
      }
      if (!sharedByOther && path.basename(resolvedExportPath) === 'SKILL.md' && isInsideDirectory(resolvedExportPath, exportRoot)) {
        const existed = await fileExists(resolvedExportPath)
        await unlink(resolvedExportPath).catch(() => {})
        if (existed) deletedExportedPath = resolvedExportPath
        const exportSkillDir = path.dirname(resolvedExportPath)
        if (exportSkillDir !== path.resolve(exportRoot) && isInsideDirectory(exportSkillDir, exportRoot)) {
          try {
            const entries = await readdir(exportSkillDir)
            if (entries.length === 0) {
              await rm(exportSkillDir, { recursive: true, force: true }).catch(() => {})
            }
          } catch {
            // Directory already removed or unreadable.
          }
        }
      }
    }
    return { deletedId: skillId, deletedExportedPath }
  }

  // ---- Scripts (Step 5) ----

  async function listScripts(projectId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const index = await readJsonSafe(path.join(dir, 'scripts.json'), { items: [] })
    const rawItems = Array.isArray(index?.items) ? index.items : []
    const items = await Promise.all(rawItems.map(async (item) => {
      let content = ''
      if (item.filePath) {
        try { content = await readFile(item.filePath, 'utf8') } catch { content = '' }
      }
      return { ...item, content }
    }))
    items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    return { projectId, items }
  }

  async function saveScript({
    projectId,
    id = '',
    title,
    concept = '',
    skillId = '',
    skillName = '',
    targetDuration = '',
    modelId = '',
    modelName = '',
    content,
  }) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const scriptsDir = path.join(dir, 'scripts')
    await mkdir(scriptsDir, { recursive: true })
    const indexPath = path.join(dir, 'scripts.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? [...index.items] : []

    const cleanTitle = String(title ?? '').trim() || `剧本-${stampString()}`
    const text = String(content ?? '')
    const timestamp = nowIso()

    const existingIdx = id ? items.findIndex((item) => item.id === id) : -1
    const filePath = existingIdx >= 0 && items[existingIdx].filePath
      ? items[existingIdx].filePath
      : path.join(scriptsDir, `${sanitizeSlug(cleanTitle, 'script')}-${Date.now().toString(36)}.md`)

    await writeFileAtomic(filePath, text, 'utf8')

    if (existingIdx >= 0) {
      const updated = {
        ...items[existingIdx],
        title: cleanTitle,
        concept: concept || items[existingIdx].concept || '',
        skillId: skillId !== undefined ? String(skillId) : (items[existingIdx].skillId || ''),
        skillName: skillName !== undefined ? String(skillName) : (items[existingIdx].skillName || ''),
        targetDuration: targetDuration || items[existingIdx].targetDuration || '',
        modelId: modelId || items[existingIdx].modelId || '',
        modelName: modelName || items[existingIdx].modelName || '',
        filePath,
        updatedAt: timestamp,
      }
      items[existingIdx] = updated
      await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
      return { ...updated, content: text }
    }

    const record = {
      id: id || crypto.randomUUID(),
      projectId,
      title: cleanTitle,
      concept: String(concept || ''),
      skillId: String(skillId || ''),
      skillName: String(skillName || ''),
      targetDuration: String(targetDuration || ''),
      modelId: String(modelId || ''),
      modelName: String(modelName || ''),
      filePath,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    items.unshift(record)
    await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
    return { ...record, content: text }
  }

  async function deleteScript(projectId, scriptId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const indexPath = path.join(dir, 'scripts.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? index.items : []
    const target = items.find((item) => item.id === scriptId)
    if (!target) {
      const err = new Error('找不到该剧本。')
      err.code = 'not-found'
      throw err
    }
    await writeFileAtomic(indexPath, JSON.stringify({ items: items.filter((item) => item.id !== scriptId) }, null, 2))
    if (target.filePath && isInsideDirectory(target.filePath, dir)) {
      await unlink(target.filePath).catch(() => {})
    }
    return { deletedId: scriptId }
  }

  // ---- Storyboards / Shot Breakdowns (Step 6) ----

  async function listStoryboards(projectId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const index = await readJsonSafe(path.join(dir, 'storyboards.json'), { items: [] })
    const rawItems = Array.isArray(index?.items) ? index.items : []
    const items = await Promise.all(rawItems.map(async (item) => {
      const detail = item.jsonPath ? await readJsonSafe(item.jsonPath, null) : null
      let markdown = ''
      if (item.markdownPath) {
        try { markdown = await readFile(item.markdownPath, 'utf8') } catch { markdown = '' }
      }
      return {
        ...item,
        summary: detail?.summary || item.summary || '',
        shots: Array.isArray(detail?.shots) ? detail.shots : [],
        markdown,
      }
    }))
    items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    return { projectId, items }
  }

  async function saveStoryboard({
    projectId,
    id = '',
    title,
    scriptId = '',
    scriptTitle = '',
    skillId = '',
    skillName = '',
    granularity = 'standard',
    modelId = '',
    modelName = '',
    summary = '',
    shots = [],
    markdown = '',
  }) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const sbDir = path.join(dir, 'storyboards')
    await mkdir(sbDir, { recursive: true })
    const indexPath = path.join(dir, 'storyboards.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? [...index.items] : []

    const cleanTitle = String(title ?? '').trim() || `镜头拆分-${stampString()}`
    const timestamp = nowIso()
    const existingIdx = id ? items.findIndex((item) => item.id === id) : -1
    const baseStem = `${sanitizeSlug(cleanTitle, 'storyboard')}-${Date.now().toString(36)}`
    const jsonPath = existingIdx >= 0 && items[existingIdx].jsonPath
      ? items[existingIdx].jsonPath
      : path.join(sbDir, `${baseStem}.json`)
    const markdownPath = existingIdx >= 0 && items[existingIdx].markdownPath
      ? items[existingIdx].markdownPath
      : path.join(sbDir, `${baseStem}.md`)

    const normalizedShots = Array.isArray(shots) ? shots : []
    await writeFileAtomic(jsonPath, JSON.stringify({ title: cleanTitle, summary, shots: normalizedShots }, null, 2))
    await writeFileAtomic(markdownPath, String(markdown || ''), 'utf8')

    if (existingIdx >= 0) {
      const updated = {
        ...items[existingIdx],
        title: cleanTitle,
        scriptId: scriptId || items[existingIdx].scriptId || '',
        scriptTitle: scriptTitle || items[existingIdx].scriptTitle || '',
        skillId: skillId || items[existingIdx].skillId || '',
        skillName: skillName || items[existingIdx].skillName || '',
        granularity: granularity || items[existingIdx].granularity || 'standard',
        modelId: modelId || items[existingIdx].modelId || '',
        modelName: modelName || items[existingIdx].modelName || '',
        summary: String(summary || ''),
        shotCount: normalizedShots.length,
        jsonPath,
        markdownPath,
        updatedAt: timestamp,
      }
      items[existingIdx] = updated
      await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
      return { ...updated, shots: normalizedShots, markdown: String(markdown || '') }
    }

    const record = {
      id: id || crypto.randomUUID(),
      projectId,
      title: cleanTitle,
      scriptId: String(scriptId || ''),
      scriptTitle: String(scriptTitle || ''),
      skillId: String(skillId || ''),
      skillName: String(skillName || ''),
      granularity: String(granularity || 'standard'),
      modelId: String(modelId || ''),
      modelName: String(modelName || ''),
      summary: String(summary || ''),
      shotCount: normalizedShots.length,
      jsonPath,
      markdownPath,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    items.unshift(record)
    await writeFileAtomic(indexPath, JSON.stringify({ items }, null, 2))
    return { ...record, shots: normalizedShots, markdown: String(markdown || '') }
  }

  async function deleteStoryboard(projectId, storyboardId) {
    const project = await resolveProject(projectId)
    const dir = projectDirOf(project)
    const indexPath = path.join(dir, 'storyboards.json')
    const index = await readJsonSafe(indexPath, { items: [] })
    const items = Array.isArray(index?.items) ? index.items : []
    const target = items.find((item) => item.id === storyboardId)
    if (!target) {
      const err = new Error('找不到该镜头拆分。')
      err.code = 'not-found'
      throw err
    }
    await writeFileAtomic(indexPath, JSON.stringify({ items: items.filter((item) => item.id !== storyboardId) }, null, 2))
    for (const p of [target.jsonPath, target.markdownPath]) {
      if (p && isInsideDirectory(p, dir)) await unlink(p).catch(() => {})
    }
    return { deletedId: storyboardId }
  }

  // ---- Visual Assets (Step 7) ----

  async function readAssetsManifest(project) {
    const manifestPath = path.join(projectDirOf(project), 'assets', 'manifest.json')
    const data = await readJsonSafe(manifestPath, { items: [] })
    return { manifestPath, items: Array.isArray(data?.items) ? data.items : [] }
  }

  async function listAssets(projectId) {
    const project = await resolveProject(projectId)
    const { items } = await readAssetsManifest(project)
    const sorted = [...items].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    return {
      projectId,
      assetsDir: path.join(projectDirOf(project), 'assets'),
      items: sorted,
    }
  }

  function normalizeAssetCategory(raw) {
    const value = String(raw ?? '').trim().toLowerCase()
    return ASSET_CATEGORIES.includes(value) ? value : 'other'
  }

  async function upsertAssets(projectId, assetsToAdd, { replace = false } = {}) {
    const project = await resolveProject(projectId)
    const { manifestPath, items } = await readAssetsManifest(project)
    const next = replace ? [] : [...items]
    const timestamp = nowIso()

    for (const raw of assetsToAdd) {
      const cleanName = String(raw?.name ?? '').trim()
      if (!cleanName) continue
      const existingIdx = raw?.id ? next.findIndex((item) => item.id === raw.id) : -1
      if (existingIdx >= 0) {
        next[existingIdx] = {
          ...next[existingIdx],
          name: cleanName,
          category: normalizeAssetCategory(raw.category ?? next[existingIdx].category),
          description: raw.description !== undefined ? String(raw.description) : next[existingIdx].description,
          prompt: raw.prompt !== undefined ? String(raw.prompt) : next[existingIdx].prompt,
          negativePrompt: raw.negativePrompt !== undefined ? String(raw.negativePrompt) : (next[existingIdx].negativePrompt || ''),
          aspectRatio: raw.aspectRatio !== undefined ? String(raw.aspectRatio) : (next[existingIdx].aspectRatio || project.aspectRatio || '1:1'),
          sourceRefs: Array.isArray(raw.sourceRefs) ? raw.sourceRefs.map(String) : (next[existingIdx].sourceRefs || []),
          scriptId: raw.scriptId !== undefined ? String(raw.scriptId) : (next[existingIdx].scriptId || ''),
          storyboardId: raw.storyboardId !== undefined ? String(raw.storyboardId) : (next[existingIdx].storyboardId || ''),
          updatedAt: timestamp,
        }
      } else {
        next.unshift({
          id: raw?.id || crypto.randomUUID(),
          projectId,
          name: cleanName,
          category: normalizeAssetCategory(raw.category),
          description: String(raw.description ?? ''),
          prompt: String(raw.prompt ?? ''),
          negativePrompt: String(raw.negativePrompt ?? ''),
          aspectRatio: String(raw.aspectRatio ?? (raw.category === 'scene' ? (project.aspectRatio || '16:9') : '1:1')),
          sourceRefs: Array.isArray(raw.sourceRefs) ? raw.sourceRefs.map(String) : [],
          scriptId: String(raw.scriptId ?? ''),
          storyboardId: String(raw.storyboardId ?? ''),
          images: Array.isArray(raw.images) ? raw.images : [],
          createdAt: timestamp,
          updatedAt: timestamp,
        })
      }
    }

    await writeFileAtomic(manifestPath, JSON.stringify({ items: next }, null, 2))
    return next
  }

  async function saveGeneratedAssetImages({ projectId, assetId, images, modelId = '', modelName = '', promptUsed = '' }) {
    const project = await resolveProject(projectId)
    const { manifestPath, items } = await readAssetsManifest(project)
    const index = items.findIndex((item) => item.id === assetId)
    if (index === -1) {
      const err = new Error('找不到目标资产项。')
      err.code = 'not-found'
      throw err
    }
    const asset = items[index]
    const categoryDir = path.join(projectDirOf(project), 'assets', asset.category || 'other')
    await mkdir(categoryDir, { recursive: true })
    const timestamp = nowIso()
    const stamp = stampString()
    const saved = []

    for (const [i, img] of images.entries()) {
      const ext = IMAGE_EXT_BY_MIME[img.mime] || 'png'
      const fileName = `${sanitizeSlug(asset.name, 'asset')}_${stamp}_${i + 1}.${ext}`
      const filePath = path.join(categoryDir, fileName)
      await writeFile(filePath, img.data)
      saved.push({
        id: crypto.randomUUID(),
        filePath,
        fileName,
        mediaType: img.mime || 'image/png',
        sizeBytes: img.data.length,
        modelId,
        modelName,
        promptUsed,
        createdAt: timestamp,
      })
    }

    const updated = {
      ...asset,
      images: [...saved, ...(Array.isArray(asset.images) ? asset.images : [])],
      updatedAt: timestamp,
    }
    const next = [...items]
    next[index] = updated
    await writeFileAtomic(manifestPath, JSON.stringify({ items: next }, null, 2))
    return { asset: updated, saved }
  }

  async function deleteAsset(projectId, assetId, { deleteFiles = true } = {}) {
    const project = await resolveProject(projectId)
    const { manifestPath, items } = await readAssetsManifest(project)
    const target = items.find((item) => item.id === assetId)
    if (!target) {
      const err = new Error('找不到该资产项。')
      err.code = 'not-found'
      throw err
    }
    const assetsRoot = path.join(projectDirOf(project), 'assets')
    await writeFileAtomic(manifestPath, JSON.stringify({ items: items.filter((item) => item.id !== assetId) }, null, 2))
    if (deleteFiles && Array.isArray(target.images)) {
      for (const img of target.images) {
        if (img?.filePath && isInsideDirectory(img.filePath, assetsRoot)) {
          await unlink(img.filePath).catch(() => {})
        }
      }
    }
    return { deletedId: assetId }
  }

  async function readAssetImage(projectId, filePath) {
    const project = await resolveProject(projectId)
    const assetsRoot = path.join(projectDirOf(project), 'assets')
    const resolved = path.resolve(String(filePath || ''))
    if (!isInsideDirectory(resolved, assetsRoot)) {
      const err = new Error('不允许读取项目资产目录以外的文件。')
      err.code = 'bad-request'
      throw err
    }
    const data = await readFile(resolved)
    return {
      mediaType: guessImageMimeType(resolved),
      dataBase64: data.toString('base64'),
      sizeBytes: data.length,
    }
  }

  return {
    resolveRoot,
    resolveDefaultBreakdownDir,
    resolveSkillsExportDir,
    resolveProject,
    projectDirOf,
    breakdownDirOf,
    listProjects,
    createProject,
    updateProject,
    deleteProject,
    initVideoUpload,
    appendVideoChunk,
    completeVideoUpload,
    getUploadedVideo,
    cancelVideoUpload,
    listBreakdowns,
    saveBreakdown,
    deleteBreakdown,
    listSkills,
    saveSkill,
    getSkillById,
    deleteSkill,
    listScripts,
    saveScript,
    deleteScript,
    listStoryboards,
    saveStoryboard,
    deleteStoryboard,
    listAssets,
    upsertAssets,
    saveGeneratedAssetImages,
    deleteAsset,
    readAssetImage,
  }
}
