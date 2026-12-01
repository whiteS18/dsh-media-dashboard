export const BREAKDOWN_PRESETS = Object.freeze({
  film: {
    label: '电影/微电影专业拉片',
    focus: '侧重叙事结构、场面调度、景别与运镜逻辑、影像风格与影调光影、声音蒙太奇与情绪节奏。',
  },
  'short-drama': {
    label: '短剧/爆款短视频拆解',
    focus: '侧重前3秒强钩子、爽点与反转密度、信息差设计、人物冲突、高频快切、画面风格影调与留存节奏。',
  },
  commercial: {
    label: '广告/TVC 创意拆解',
    focus: '侧重痛点引入、卖点可视化、视觉锤记忆点、质感风格与影调氛围、情绪转折、品牌露出时机与 CTA 收束。',
  },
  animation: {
    label: '动画/二次元分镜拆解',
    focus: '侧重画风流派与美术影调、角色造型辨识度、夸张演出与表情管理、作画张数节奏、场景层次与特效氛围。',
  },
})

export function buildBreakdownPrompts({
  preset = 'film',
  videoName = 'video',
  durationSec = 0,
  customInstructions = '',
  frameTimestamps = [],
} = {}) {
  const presetInfo = BREAKDOWN_PRESETS[preset] || BREAKDOWN_PRESETS.film
  const systemPrompt = [
    '你是一位资深导演、摄影指导、剪辑师与视听语言分析师，擅长对视频进行结构化、可复用的专业拉片分析。',
    '请先判定作品形态（单支短片/电影、生活剧日更连载——每集一个独立日常故事、剧情短剧连载——多集主线、有伏笔与分集钩子），并在分析中体现该形态对应的叙事节奏与连续性特征。',
    '在拉片过程中，请同步深入分析影片的「视觉风格」（画风流派、影像质感、摄影与美术美学特征）与「影调体系」（明暗基调如高调/中间调/低调、反差特征如硬调/软调与光比、色温与调色方案、布光逻辑及影调随情绪的演变），确保结论具体、可复刻，避免空泛形容词。',
    '请直接输出清晰、详尽的 Markdown 文档，不要输出寒暄或多余解释。',
    '如果提供的是按时间点提取的关键帧序列，请严格结合帧时间戳推断镜号变化、景别、运镜趋势、视觉风格、影调明暗与色彩变化及叙事推进，并在不确定音频细节处注明“[基于关键帧推断]”。',
  ].join('\n')

  const metaLines = [
    `- 视频名称：${videoName}`,
    `- 分析模式：${presetInfo.label}（${presetInfo.focus}）`,
  ]
  if (durationSec > 0) metaLines.push(`- 视频总时长：约 ${Math.round(durationSec * 10) / 10} 秒`)
  if (Array.isArray(frameTimestamps) && frameTimestamps.length > 0) {
    metaLines.push(`- 已提取关键帧数量：${frameTimestamps.length} 帧（时间点：${frameTimestamps.join(', ')}）`)
  }
  if (customInstructions && customInstructions.trim()) {
    metaLines.push(`- 用户补充要求：${customInstructions.trim()}`)
  }

  const userPrompt = [
    '请对当前视频进行完整拉片，并严格按以下 Markdown 结构输出：',
    '',
    '### 输入素材信息',
    ...metaLines,
    '',
    '### 输出文档结构要求',
    `# 《${videoName}》拉片分析报告`,
    '',
    '## 1. 整体概览与定位',
    '- 题材类型、核心主题、目标受众、整体基调与情绪曲线',
    '- 作品形态判定（单支短片 / 生活剧日更连载 / 剧情短剧连载）及判定依据',
    '- 整体风格与影调速写：概括核心视觉画风、明暗影调（高调/中间调/低调，硬调/软调）与主色调气质',
    '- 核心亮点与记忆点（3-5 条）',
    '',
    '## 2. 叙事结构与节奏拆解',
    '- 按时间段划分起承转合（钩子/铺垫/冲突升级/转折/高潮/尾声）',
    '- 信息释放节奏与观众注意力抓手',
    '',
    '## 3. 逐镜拉片表',
    '使用标准 Markdown 表格输出（逐镜记录画面与风格、影调/光影变化）：',
    '| 镜号 | 时间码 | 景别 | 机位/运镜 | 画面主体与动作 | 风格与影调/光影 | 台词/音效 | 叙事与情绪作用 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    '',
    '## 4. 风格与影调专项分析',
    '- **视觉风格与美学流派**：画风定位（如电影写实、胶片复古、赛博霓虹、港风、纪实、国风、二次元等）、导演/影像风格气质、写实与风格化程度',
    '- **画面质感与摄影特征**：胶片颗粒/数字锐度、柔焦/暗角/眩光、焦段与景深倾向、材质肌理表现',
    '- **明暗影调与光比（Tone & Contrast）**：主体影调类型（高调/中间调/低调；硬调/软调）、明暗反差与典型光比、高光滚落与暗部细节保留特征',
    '- **色彩与调色方案（Color & Grading）**：主色调、辅助色、点缀色（可给近似色系或参考 HEX）、色温倾向、饱和度/明度策略、高光与阴影分离调色特征',
    '- **布光逻辑与空间氛围**：主光/辅光/轮廓光方向、自然光与实景光源（窗光/霓虹/顶灯等）运用、空气感与环境介质（雾/雨/光束/反光等）',
    '- **影调与风格的叙事演变**：不同段落或情绪节点之间影调、色调与画面质感的切换规律及其心理映射',
    '',
    '## 5. 视听语言与服化道总结',
    '- **构图与景别偏好**：常用景别比例、构图法则、空间透视',
    '- **运镜与剪辑节奏**：平均镜头时长感、动静切换、转场技巧',
    '- **人物造型与服化道**：视觉符号、材质质感、时代/风格特征',
    '- **声音与台词风格**：台词密度、情绪停顿、音效/配乐配合',
    '',
    '## 6. 可复用创作技法提炼',
    '- 提炼 5-8 条可直接用于同风格新剧本/分镜创作的实操规则（涵盖叙事节奏、镜头语法，以及可复刻的风格/影调参数与视觉关键词）',
    '- 若为连载形态，额外提炼「连载规则」：生活剧（日更）侧重单集独立成篇模板、固定角色人设、高频场景复用与轻量连续性——允许在前几集埋下轻量伏笔或系列暗线（如反复出现的物件、角色过往碎片），在后续集数回收；剧情短剧侧重整体分集大纲、每集开头钩子/结尾悬念与伏笔埋设回收',
  ].join('\n')

  return { systemPrompt, userPrompt }
}

export function buildStyleDistillPrompts({
  skillName,
  focus = '',
  documents = [],
} = {}) {
  const systemPrompt = [
    '你是一位顶尖的影视风格架构师与 Prompt / Skill 工程师。',
    '你的任务是从多篇拉片分析文档中归纳共性规律，提炼出一份高复用性、可直接驱动后续剧本创作、镜头拆分与美术资产出图的「风格 Skill」Markdown 文档。',
    '提炼前先判定素材的作品形态（单支短片 / 生活剧日更连载 / 剧情短剧连载），并在 Skill 中显式标注：生活剧侧重单集独立成篇、固定角色人设与高频场景复用，但同样可以在前几集埋下轻量伏笔或系列暗线并在后续集数回收；剧情短剧侧重整体分集大纲、每集钩子与伏笔管理。',
    '要求：提炼出的规则必须具体、可执行、可检验，避免空泛形容词；必须包含明确的美术色彩/材质/光影规范以便后续生图保持统一风格。',
    '只输出完整 Markdown 内容，不要包裹在额外的代码块中。',
  ].join('\n')

  const docBlocks = documents.map((doc, idx) => [
    `--- 参考文档 ${idx + 1}: ${doc.title || `文档${idx + 1}`} ---`,
    String(doc.content || '').trim().slice(0, 28000),
  ].join('\n'))

  const userPrompt = [
    `请根据以下 ${documents.length} 篇拉片/参考文档，提炼并制作风格 Skill：《${skillName}》。`,
    focus && focus.trim() ? `重点提炼方向：${focus.trim()}` : '',
    '',
    '请严格输出以下结构（无需手动写 YAML frontmatter，系统会自动补全规范头信息）：',
    `# ${skillName} — 创作风格 Skill`,
    '',
    '## 1. 风格核心定义与适用场景',
    '- 一句话风格定位、核心情绪张力、受众预期',
    '',
    '## 2. 叙事结构与节奏公式',
    '- 标准结构模板（开篇钩子、冲突推进节点、反转/高潮设计、结尾留白或爆点）',
    '- 节奏控制指标（单场长度、信息密度、情绪起伏规律）',
    '- 作品形态与连载规则：单支短片 / 生活剧日更连载（每集独立小故事、固定角色与场景复用、轻量连续性，可埋轻量伏笔或系列暗线并择机回收）/ 剧情短剧连载（分集大纲、每集钩子与结尾悬念、伏笔埋设与回收）',
    '',
    '## 3. 镜头语法与场面调度规范',
    '- 标志性景别组合、机位角度、运镜偏好、转场与剪辑节奏规范',
    '',
    '## 4. 视觉美学与美术资产指南（供角色/三视图/道具/场景出图使用）',
    '- 画风定位（写实/胶片/赛博/国风/二次元等具体描述）',
    '- 标准调色板（主色、辅助色、点缀色及光影质感）',
    '- 人物造型与服化道规则、场景空间氛围规则',
    '- 可复用的英文视觉风格关键词（Style Keywords，供生图 Prompt 追加）',
    '',
    '## 5. 人物塑造与台词风格',
    '- 角色反差/弧光模板、对白长度、潜台词风格与口吻禁忌',
    '',
    '## 6. 剧本与分镜执行指令（Checklist）',
    '- 6-10 条必须执行的创作指令',
    '',
    '## 7. 风格禁忌（Don\'ts）',
    '- 明确列出破坏该风格一致性的常见错误',
    '',
    '### 待提炼参考文档集合',
    ...docBlocks,
  ].filter(Boolean).join('\n\n')

  return { systemPrompt, userPrompt }
}

export function ensureSkillFrontmatter(markdown, { slug, name, description = '', sourceCount = 0 } = {}) {
  const raw = String(markdown || '').trim()
  if (raw.startsWith('---\n') || raw.startsWith('---\r\n')) {
    return raw
  }
  const cleanDesc = (description || extractFirstSummaryLine(raw) || `${name} 影视创作风格 Skill`)
    .replace(/[\r\n]+/g, ' ')
    .replace(/"/g, '\\"')
    .slice(0, 160)
  const cleanName = String(name || slug || 'style-skill').replace(/[\r\n]+/g, ' ').replace(/"/g, '\\"')
  const frontmatter = [
    '---',
    `name: ${slug || 'style-skill'}`,
    `title: "${cleanName}"`,
    `description: "${cleanDesc}"`,
    `source_count: ${Number(sourceCount) || 0}`,
    `updated_at: ${new Date().toISOString()}`,
    '---',
    '',
  ].join('\n')
  return `${frontmatter}${raw}`
}

function extractFirstSummaryLine(markdown) {
  const lines = String(markdown || '').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim().replace(/^[-*>\s]+/, '')
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('---')) continue
    return trimmed
  }
  return ''
}

export function buildScriptPrompts({
  project = {},
  skill = null,
  title = '',
  concept = '',
  targetDuration = '',
  charactersHint = '',
  extraRequirements = '',
  autoMode = false,
} = {}) {
  const systemPrompt = [
    '你是一位资深编剧与故事总监。',
    '创作前先根据风格 Skill 与用户构思自动判定作品形态（单支短片 / 生活剧日更连载 / 剧情短剧连载），并在剧本开头标注判定结果：生活剧每集为独立日常小故事、强调固定角色与高频场景复用，可在前几集埋下轻量伏笔或系列暗线（如反复出现的物件、角色过往碎片）并在后续集数回收；剧情短剧需给出整体分集大纲、每集开头钩子与结尾悬念、伏笔承接；单支短片按完整起承转合一次性讲完。',
    '你会严格遵循所提供的「风格 Skill」规则，将用户的创作构思转化为专业、画面感极强、可直接进入分镜拆分与美术资产设计的完整 Markdown 剧本。',
    '要求：剧本中必须清晰写明人物外貌服化道特征、核心道具细节、核心场景环境氛围，以便下一步进行镜头拆分和角色/三视图/道具/场景资产创作。',
  ].join('\n')

  const parts = [
    '### 项目信息',
    `- 项目名称：${project.name || '未命名项目'}`,
    `- 媒介类型：${project.genre || '短剧 / 视频'}`,
    `- 画幅比例：${project.aspectRatio || '16:9'}`,
    project.visualStyleNotes ? `- 项目视觉备注：${project.visualStyleNotes}` : '',
    '',
    ...(autoMode
      ? [
          '### 创作模式：全自动',
          '- 剧名、故事构思、人物设定均由你依据下方风格 Skill 自主创作',
          '- 作品形态（单支短片 / 单集短剧 / 多集短剧）、集数与每集时长也由你根据 Skill 特征与平台常规自动决定',
          extraRequirements ? `- 额外创作要求：${extraRequirements}` : '',
        ]
      : [
          '### 用户创作构思',
          title ? `- 暂定剧名：${title}` : '',
          `- 核心构思：\n${concept.trim()}`,
          targetDuration ? `- 目标时长/篇幅：${targetDuration}` : '',
          charactersHint ? `- 角色补充设定：${charactersHint}` : '',
          extraRequirements ? `- 额外创作要求：${extraRequirements}` : '',
        ]),
  ]

  if (skill && skill.content) {
    parts.push(
      '',
      `### 必须严格执行的风格 Skill：${skill.name}`,
      String(skill.content).slice(0, 24000),
    )
  }

  parts.push(
    '',
    '### 请按以下 Markdown 结构输出完整剧本',
    `# 《${title || (autoMode ? '剧名由你根据风格 Skill 创作' : '待定剧名')}》`,
    '',
    '## 1. 故事梗概与核心看点',
    '- 一句话梗概、主题、情绪钩子与高潮设计',
    '- 作品形态判定（单支短片 / 生活剧日更连载 / 剧情短剧连载）及判定依据',
    '',
    '## 2. 人物设定表（含视觉特征）',
    '- 列出所有主要角色：姓名、年龄/身份、性格特点、外貌特征、服装配色与关键配饰',
    '',
    '## 3. 核心场景与关键道具清单',
    '- **核心场景**：列出每个重要场景的地点、时间、光影色彩与空间陈设',
    '- **关键道具**：列出推动剧情的关键道具外形、材质与状态变化',
    '',
    '## 4. 完整分场剧本',
    '- 按标准场号编写（如 `## 第一场：内 / 地点 / 日或夜`）',
    '- 每场包含：环境氛围描写、人物动作与微表情（强视觉化）、台词、关键音效/配乐提示',
    '- 按判定的作品形态组织集数：剧情短剧多集时按 `## 第X集` 分集输出，每集开头有钩子、结尾有悬念，文末附整体分集大纲与伏笔清单；生活剧日更连载每集为独立日常小故事，可按 `## 第X集` 分集输出，附固定角色与高频场景速查，并在文末附「系列暗线/轻量伏笔」清单标注各集埋设与回收位置；单集/短片直接输出全部场次',
  )

  return { systemPrompt, userPrompt: parts.filter(Boolean).join('\n') }
}

export function buildScriptRevisePrompts({ scriptContent, skill = null, feedback = '' } = {}) {
  const systemPrompt = [
    '你是一位资深编剧与剧本医生。请严格按照用户的修改意见对现有剧本进行润色和修订，保持或强化原风格 Skill 的一致性和视觉化细节。',
    '直接输出修订后的完整 Markdown 剧本。',
  ].join('\n')

  const parts = [
    '### 修改意见',
    feedback.trim(),
  ]
  if (skill && skill.content) {
    parts.push('', `### 风格 Skill（${skill.name}）`, String(skill.content).slice(0, 16000))
  }
  parts.push('', '### 原剧本内容', String(scriptContent || '').slice(0, 32000))
  return { systemPrompt, userPrompt: parts.join('\n') }
}

export function buildShotBreakdownPrompts({
  project = {},
  script = {},
  skill = null,
  granularity = 'standard',
  extraRequirements = '',
} = {}) {
  const granularityDesc = granularity === 'detailed'
    ? '电影级精细分镜（每个动作节拍与反应镜头单独拆分，镜号更细密）'
    : granularity === 'compact'
      ? '精简核心分镜（聚焦关键叙事节点与重点画面）'
      : '标准制作分镜（可直接用于实拍或 AI 视频/分镜制作）'

  const systemPrompt = [
    '你是一位资深影视分镜师与摄影指导。',
    '请根据输入的完整剧本（及风格 Skill），将其拆分为详细、可执行的逐镜头分镜表。',
    '重要：你必须严格返回一个合法的 JSON 对象（可用 ```json ... ``` 包裹，不要包含 JSON 之外的多余说明）。',
    'JSON 结构如下：',
    '{',
    '  "summary": "整体分镜概览：总场次、总镜头数、预估总时长、视听节奏说明",',
    '  "shots": [',
    '    {',
    '      "shotNumber": "S01-01",',
    '      "scene": "第一场 · 场景名称",',
    '      "durationSec": 3.5,',
    '      "shotSize": "远景 / 全景 / 中景 / 近景 / 特写 / 大特写",',
    '      "cameraAngle": "平视 / 俯拍 / 仰拍 / 过肩 / 主观视角",',
    '      "cameraMovement": "固定 / 缓推 / 拉远 / 横摇 / 跟拍 / 手持",',
    '      "visualDescription": "详细画面构图、人物站位、动作、微表情与前景/背景元素",',
    '      "lightingColor": "光线方向、色温、主色调与氛围",',
    '      "dialogue": "该镜头内的台词或旁白（无则为空字符串）",',
    '      "audioSfx": "环境音、动作音效、BGM 情绪提示",',
    '      "characters": ["出场角色名"],',
    '      "props": ["涉及的关键道具"],',
    '      "location": "核心场景名",',
    '      "imagePrompt": "适合直接用于 AI 生图的高质量详细画面描述（包含画风、景别、光影与构图）"',
    '    }',
    '  ]',
    '}',
  ].join('\n')

  const parts = [
    '### 项目与分镜参数',
    `- 项目名称：${project.name || '未命名项目'}`,
    `- 画幅比例：${project.aspectRatio || '16:9'}`,
    `- 拆分粒度：${granularityDesc}`,
    '- 若剧本标注了作品形态与分集结构（生活剧日更连载 / 剧情短剧连载），请按集组织镜号（如 `S02-01` 表示第 2 集第 1 镜），并让每集镜头数与时长符合该形态的单集规格',
    extraRequirements ? `- 额外分镜要求：${extraRequirements}` : '',
    '',
    `### 输入剧本：《${script.title || '未命名剧本'}》`,
    String(script.content || '').slice(0, 32000),
  ]

  if (skill && skill.content) {
    parts.push('', `### 风格 Skill（${skill.name}）`, String(skill.content).slice(0, 14000))
  }

  return { systemPrompt, userPrompt: parts.filter(Boolean).join('\n') }
}

export function extractJsonFromText(rawText) {
  const text = String(rawText || '').trim()
  if (!text) return null

  const fencedMatches = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)]
  for (const match of fencedMatches) {
    try {
      return JSON.parse(match[1].trim())
    } catch {
      // try next block
    }
  }

  try {
    return JSON.parse(text)
  } catch {
    // scan for outer object/array braces
  }

  const firstObj = text.indexOf('{')
  const lastObj = text.lastIndexOf('}')
  if (firstObj !== -1 && lastObj > firstObj) {
    try {
      return JSON.parse(text.slice(firstObj, lastObj + 1))
    } catch {
      // ignore
    }
  }

  const firstArr = text.indexOf('[')
  const lastArr = text.lastIndexOf(']')
  if (firstArr !== -1 && lastArr > firstArr) {
    try {
      return JSON.parse(text.slice(firstArr, lastArr + 1))
    } catch {
      // ignore
    }
  }
  return null
}

function normalizeStringList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item ?? '').trim()).filter(Boolean)
  if (typeof value === 'string' && value.trim()) {
    return value.split(/[,，、;；]+/).map((s) => s.trim()).filter(Boolean)
  }
  return []
}

export function parseShotBreakdownResponse(rawText) {
  const parsed = extractJsonFromText(rawText)
  const rawShots = Array.isArray(parsed)
    ? parsed
    : (Array.isArray(parsed?.shots) ? parsed.shots : [])
  const summary = typeof parsed?.summary === 'string' ? parsed.summary.trim() : ''

  const shots = rawShots.map((shot, idx) => ({
    id: `shot-${idx + 1}`,
    shotNumber: String(shot?.shotNumber || shot?.shot_number || `S${String(idx + 1).padStart(2, '0')}`).trim(),
    scene: String(shot?.scene || '').trim(),
    durationSec: Number.isFinite(Number(shot?.durationSec ?? shot?.duration))
      ? Number(shot?.durationSec ?? shot?.duration)
      : 3,
    shotSize: String(shot?.shotSize || shot?.shot_size || '').trim(),
    cameraAngle: String(shot?.cameraAngle || shot?.camera_angle || '').trim(),
    cameraMovement: String(shot?.cameraMovement || shot?.camera_movement || '').trim(),
    visualDescription: String(shot?.visualDescription || shot?.visual_description || shot?.visual || '').trim(),
    lightingColor: String(shot?.lightingColor || shot?.lighting_color || '').trim(),
    dialogue: String(shot?.dialogue || '').trim(),
    audioSfx: String(shot?.audioSfx || shot?.audio_sfx || shot?.audio || '').trim(),
    characters: normalizeStringList(shot?.characters),
    props: normalizeStringList(shot?.props),
    location: String(shot?.location || '').trim(),
    imagePrompt: String(shot?.imagePrompt || shot?.image_prompt || '').trim(),
  }))

  const markdown = shots.length > 0
    ? formatShotsToMarkdown({ summary, shots })
    : String(rawText || '').trim()

  return { summary, shots, markdown }
}

function escapeCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')
}

export function formatShotsToMarkdown({ title = '', summary = '', shots = [] } = {}) {
  const lines = []
  if (title) lines.push(`# ${title} — 镜头拆分表`, '')
  if (summary) lines.push('## 分镜总览', '', summary, '')
  const totalSec = shots.reduce((acc, s) => acc + (Number(s.durationSec) || 0), 0)
  lines.push(`> 共 ${shots.length} 个镜头 · 预估总时长约 ${Math.round(totalSec * 10) / 10} 秒`, '')
  lines.push('## 逐镜详情', '')
  lines.push('| 镜号 | 场次/场景 | 时长(s) | 景别 | 机位/运镜 | 画面与动作描述 | 光影色彩 | 台词/音效 | 角色与道具 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const shot of shots) {
    const cam = [shot.cameraAngle, shot.cameraMovement].filter(Boolean).join(' / ')
    const audio = [shot.dialogue ? `台词：${shot.dialogue}` : '', shot.audioSfx ? `音效：${shot.audioSfx}` : '']
      .filter(Boolean)
      .join('；')
    const entities = [
      shot.characters?.length ? `角色：${shot.characters.join('、')}` : '',
      shot.props?.length ? `道具：${shot.props.join('、')}` : '',
    ].filter(Boolean).join('；')
    lines.push(
      `| ${escapeCell(shot.shotNumber)} | ${escapeCell(shot.scene || shot.location)} | ${escapeCell(shot.durationSec)} | ${escapeCell(shot.shotSize)} | ${escapeCell(cam)} | ${escapeCell(shot.visualDescription)} | ${escapeCell(shot.lightingColor)} | ${escapeCell(audio)} | ${escapeCell(entities)} |`,
    )
  }
  return lines.join('\n')
}

export function buildAssetExtractionPrompts({
  project = {},
  script = null,
  storyboard = null,
  skill = null,
  categories = ['character', 'turnaround', 'prop', 'scene'],
  extraRequirements = '',
} = {}) {
  const categoryLabels = {
    character: 'character（人物角色定妆/概念图）',
    turnaround: 'turnaround（人物角色三视图：正面、侧面、背面标准设定图）',
    prop: 'prop（关键道具设定图）',
    scene: 'scene（核心场景氛围/环境概念图）',
    storyboard: 'storyboard（重点镜头分镜关键帧参考图）',
    other: 'other（服装、载具、生物、特效等其他视觉资产）',
  }

  const systemPrompt = [
    '你是一位资深影视美术指导与概念设计总监。',
    '请根据输入的剧本、镜头拆分以及风格 Skill，系统性地整理出制作所需的视觉美术资产清单，并为每项资产编写可直接用于 AI 生图模型的高质量绘图 Prompt。',
    '必须满足：',
    '1. 所有资产必须保持统一的世界观、年代感、画风、调色与光影体系；',
    '2. 每位主要角色都应生成 character（角色定妆概念图）以及 turnaround（角色标准三视图：front view, side profile view, back view, full body character turnaround reference sheet, clean neutral studio background, consistent outfit and proportions）；',
    '3. 每个核心道具生成 prop（道具设定图，结构与材质细节清晰）；',
    '4. 每个核心场景生成 scene（场景概念图，结合项目画幅比例与氛围光影）；',
    '5. 严格返回合法 JSON 对象（可用 ```json ... ``` 包裹），不要输出额外闲聊。',
    'JSON 格式：',
    '{',
    '  "artDirection": "整体美术风格与一致性规范总结",',
    '  "assets": [',
    '    {',
    '      "name": "资产名称（如：林深 - 角色定妆图 / 林深 - 角色三视图 / 老式黄铜怀表 - 道具图 / 雨夜霓虹旧巷 - 场景图）",',
    '      "category": "character | turnaround | prop | scene | storyboard | other",',
    '      "description": "中文设定说明（外形、服饰、材质、配色、细节要点）",',
    '      "prompt": "高质量详细英文绘图 Prompt（包含主体细节、构图、镜头/视角、材质、光影、统一美术风格关键词）",',
    '      "negativePrompt": "需避免的元素（如 blurry, distorted anatomy, extra limbs, watermark, text）",',
    '      "aspectRatio": "1:1 | 16:9 | 9:16 | 3:2 | 2:3",',
    '      "sourceRefs": ["关联场次或镜号，如 S01-01"]',
    '    }',
    '  ]',
    '}',
  ].join('\n')

  const requestedCats = (Array.isArray(categories) && categories.length > 0 ? categories : ['character', 'turnaround', 'prop', 'scene'])
    .map((c) => categoryLabels[c] || c)
    .join('、')

  const parts = [
    '### 项目信息',
    `- 项目名称：${project.name || '未命名项目'}`,
    `- 题材类型：${project.genre || '影视创作'}`,
    `- 画幅比例：${project.aspectRatio || '16:9'}`,
    project.visualStyleNotes ? `- 视觉备注：${project.visualStyleNotes}` : '',
    `- 需要提取的资产类别：${requestedCats}`,
    extraRequirements ? `- 额外要求：${extraRequirements}` : '',
  ]

  if (skill && skill.content) {
    parts.push('', `### 风格 Skill 美术指导（${skill.name}）`, String(skill.content).slice(0, 12000))
  }
  if (script && script.content) {
    parts.push('', `### 剧本内容（${script.title || '剧本'}）`, String(script.content).slice(0, 20000))
  }
  if (storyboard) {
    const sbText = storyboard.markdown || formatShotsToMarkdown(storyboard)
    parts.push('', `### 镜头拆分内容（${storyboard.title || '镜头拆分'}）`, String(sbText).slice(0, 20000))
  }

  return { systemPrompt, userPrompt: parts.filter(Boolean).join('\n') }
}

export function parseAssetPlanResponse(rawText, defaultAspectRatio = '16:9') {
  const parsed = extractJsonFromText(rawText)
  const rawAssets = Array.isArray(parsed)
    ? parsed
    : (Array.isArray(parsed?.assets) ? parsed.assets : [])
  const artDirection = typeof parsed?.artDirection === 'string' ? parsed.artDirection.trim() : ''

  const validCats = new Set(['character', 'turnaround', 'prop', 'scene', 'storyboard', 'other'])
  const assets = rawAssets
    .map((item) => {
      const name = String(item?.name || '').trim()
      if (!name) return null
      const rawCat = String(item?.category || 'other').trim().toLowerCase()
      const category = validCats.has(rawCat) ? rawCat : 'other'
      const fallbackAspect = category === 'turnaround'
        ? '3:2'
        : category === 'scene' || category === 'storyboard'
          ? (defaultAspectRatio || '16:9')
          : '1:1'
      return {
        name,
        category,
        description: String(item?.description || '').trim(),
        prompt: String(item?.prompt || '').trim(),
        negativePrompt: String(item?.negativePrompt || item?.negative_prompt || '').trim(),
        aspectRatio: String(item?.aspectRatio || item?.aspect_ratio || fallbackAspect).trim(),
        sourceRefs: normalizeStringList(item?.sourceRefs || item?.source_refs),
      }
    })
    .filter(Boolean)

  return { artDirection, assets }
}
