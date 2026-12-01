import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildBreakdownPrompts,
  buildScriptPrompts,
  buildShotBreakdownPrompts,
  buildStyleDistillPrompts,
  ensureSkillFrontmatter,
  parseAssetPlanResponse,
  parseShotBreakdownResponse,
} from '../src/prompts.js'

test('buildBreakdownPrompts includes frame timestamps and custom instructions', () => {
  const { systemPrompt, userPrompt } = buildBreakdownPrompts({
    preset: 'short-drama',
    videoName: 'hook-demo.mp4',
    durationSec: 45,
    customInstructions: '重点关注开头3秒反转',
    frameTimestamps: ['00:01', '00:05'],
  })
  assert.ok(systemPrompt.includes('关键帧'))
  assert.ok(userPrompt.includes('hook-demo.mp4'))
  assert.ok(userPrompt.includes('00:01, 00:05'))
  assert.ok(userPrompt.includes('重点关注开头3秒反转'))
})

test('buildBreakdownPrompts analyzes visual style and cinematographic tone across overview, shot table, and dedicated section', () => {
  const { systemPrompt, userPrompt } = buildBreakdownPrompts({
    preset: 'film',
    videoName: 'noir-rain.mp4',
  })
  assert.ok(systemPrompt.includes('视觉风格'))
  assert.ok(systemPrompt.includes('影调体系'))
  assert.ok(userPrompt.includes('整体风格与影调速写'))
  assert.ok(userPrompt.includes('风格与影调/光影'))
  assert.ok(userPrompt.includes('## 4. 风格与影调专项分析'))
  assert.ok(userPrompt.includes('明暗影调与光比'))
  assert.ok(userPrompt.includes('色彩与调色方案'))
  assert.ok(userPrompt.includes('影调与风格的叙事演变'))
})

test('series-form guidance appears in breakdown, distill, script, and storyboard prompts', () => {
  const breakdown = buildBreakdownPrompts({ preset: 'short-drama', videoName: 'ep1.mp4' })
  assert.ok(breakdown.systemPrompt.includes('生活剧日更连载'))
  assert.ok(breakdown.userPrompt.includes('作品形态判定'))
  assert.ok(breakdown.userPrompt.includes('连载规则'))

  const distill = buildStyleDistillPrompts({ skillName: '日常风', documents: [{ title: 'd', content: 'c' }] })
  assert.ok(distill.systemPrompt.includes('剧情短剧连载'))
  assert.ok(distill.userPrompt.includes('作品形态与连载规则'))

  const script = buildScriptPrompts({ concept: '测试构思' })
  assert.ok(script.systemPrompt.includes('自动判定作品形态'))
  assert.ok(script.userPrompt.includes('伏笔清单'))

  const shots = buildShotBreakdownPrompts({ script: { title: 's', content: '剧本' } })
  assert.ok(shots.userPrompt.includes('S02-01'))
})

test('ensureSkillFrontmatter prepends valid YAML frontmatter when missing', () => {
  const withFm = ensureSkillFrontmatter('# 赛博悬疑风格\n\n冷暖对比强。', {
    slug: 'cyber-noir',
    name: '赛博悬疑风格',
    sourceCount: 3,
  })
  assert.ok(withFm.startsWith('---\nname: cyber-noir\n'))
  assert.ok(withFm.includes('source_count: 3'))

  const already = '---\nname: existing\n---\n# Body'
  assert.equal(ensureSkillFrontmatter(already, { slug: 'other', name: 'Other' }), already)
})

test('buildStyleDistillPrompts merges multiple breakdown and manual documents', () => {
  const { userPrompt } = buildStyleDistillPrompts({
    skillName: '悬疑快切',
    documents: [
      { title: '拉片1', content: '内容A' },
      { title: '手动文档2', content: '内容B' },
    ],
  })
  assert.ok(userPrompt.includes('拉片1'))
  assert.ok(userPrompt.includes('手动文档2'))
  assert.ok(userPrompt.includes('内容A'))
  assert.ok(userPrompt.includes('内容B'))
})

test('parseShotBreakdownResponse extracts fenced JSON shots and builds Markdown table', () => {
  const raw = '```json\n' + JSON.stringify({
    summary: '共 2 镜，悬疑开场。',
    shots: [
      {
        shotNumber: 'S01-01',
        scene: '第一场 · 雨夜站台',
        durationSec: 3,
        shotSize: '远景',
        cameraAngle: '低角度',
        cameraMovement: '缓推',
        visualDescription: '暴雨倾盆的地铁口',
        lightingColor: '冷青霓虹',
        dialogue: '',
        audioSfx: '雷声与雨滴',
        characters: ['林深'],
        props: ['黄铜怀表'],
        location: '地铁口',
        imagePrompt: 'cinematic wide shot rainy subway entrance neon cyan lighting',
      },
    ],
  }) + '\n```'
  const parsed = parseShotBreakdownResponse(raw)
  assert.equal(parsed.summary, '共 2 镜，悬疑开场。')
  assert.equal(parsed.shots.length, 1)
  assert.equal(parsed.shots[0].shotNumber, 'S01-01')
  assert.deepEqual(parsed.shots[0].characters, ['林深'])
  assert.ok(parsed.markdown.includes('| S01-01 |'))
  assert.ok(parsed.markdown.includes('黄铜怀表'))
})

test('parseAssetPlanResponse extracts characters, turnarounds, props, and scenes', () => {
  const raw = JSON.stringify({
    artDirection: '赛博胶片写实风格',
    assets: [
      { name: '林深 - 角色定妆图', category: 'character', description: '风衣侦探', prompt: 'portrait of detective' },
      { name: '林深 - 角色三视图', category: 'turnaround', description: '正侧背三视图', prompt: 'character turnaround sheet front side back' },
      { name: '黄铜怀表', category: 'prop', description: '破损表盖', prompt: 'brass pocket watch prop design' },
      { name: '雨夜站台', category: 'scene', description: '霓虹雨夜', prompt: 'rainy neon subway platform concept art' },
    ],
  })
  const plan = parseAssetPlanResponse(raw, '16:9')
  assert.equal(plan.artDirection, '赛博胶片写实风格')
  assert.equal(plan.assets.length, 4)
  assert.equal(plan.assets[1].aspectRatio, '3:2')
  assert.equal(plan.assets[3].aspectRatio, '16:9')
})
