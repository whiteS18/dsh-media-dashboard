import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const source = await readFile(new URL('../dist/client.js', import.meta.url), 'utf8')

function createHarness({ primitivesMock = {}, formSnapshot } = {}) {
  let definition
  const context = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
    console, AbortController, Intl, Date, URL,
  }
  vm.runInNewContext(source, context)

  let queue = []
  let idx = 0
  const React = {
    createElement(type, props, ...children) { return { type, props: props || {}, children } },
    useState(initial) {
      const slot = queue[idx++]
      if (Array.isArray(slot)) return slot
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useEffect() {},
    useCallback(fn) { return fn },
    useSyncExternalStore(_sub, getSnap) { return getSnap() },
    useId() { return 'media-test-id' },
    useRef(val) { return { current: val ?? null } },
    __setQueue(next) { queue = next || []; idx = 0 },
  }

  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitivesMock
    throw new Error(`Unexpected require: ${name}`)
  })

  let zhDict = {}
  const registrations = []
  const form = {
    snapshot: formSnapshot || {
      status: 'ready',
      writable: true,
      value: {
        models: [
          {
            id: 'm1',
            name: 'Gemini Pro 拉片',
            baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            modelName: 'gemini-2.5-pro',
            apiFormat: 'gemini',
            role: 'multimodal',
            hasApiKey: true,
          },
        ],
        projectsRootDir: '~/dsh-media-workspace',
        defaultBreakdownDir: '~/dsh-media-workspace/breakdowns',
        skillsExportDir: '~/.dsh/skills',
        selectedProjectId: 'p1',
      },
    },
    getSnapshot() { return this.snapshot },
    subscribe() { return () => {} },
    set: async () => true,
    mutate: async () => true,
  }

  const ctx = {
    effect(setup) { return setup() },
    locale: {
      register(_ns, dicts) { zhDict = dicts.zh || {}; return () => {} },
      bind() { return (key) => zhDict[key] ?? key },
    },
    configForms: { get: () => form },
    remote: { credentials: { set: async () => ({ ok: true }), unset: async () => ({ ok: true }) } },
    connection: { rpc: { call: async () => ({ ok: true, value: {} }) } },
    layout: {
      panelInfo: { getSnapshot: () => ({ activePanelId: null }) },
      selectPanel() {},
    },
    slots: {
      inject(_owner, setup) { return setup() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  }
  plugin.apply(ctx)
  const main = registrations.find((r) => r.options.name === 'main')
  assert.ok(main)
  const props = { ...main.options.inject(), t: (key) => zhDict[key] ?? key }

  function render(stateMap = {}) {
    const texts = []
    const nodes = []
    const visit = (node) => {
      if (node === null || node === undefined || node === false || node === true) return
      if (Array.isArray(node)) { node.forEach(visit); return }
      if (typeof node === 'string' || typeof node === 'number') { texts.push(String(node)); return }
      if (typeof node !== 'object') return
      const { type, props: nodeProps, children } = node
      if (typeof type === 'function') {
        React.__setQueue(stateMap[type.name] || [])
        visit(type({ ...nodeProps, children }))
        return
      }
      nodes.push({ tag: type, props: nodeProps || {} })
      if (nodeProps?.anchor) visit(nodeProps.anchor)
      if (nodeProps?.footer) visit(nodeProps.footer)
      children.forEach(visit)
    }
    visit(React.createElement(main.component, props))
    return { text: texts.join(' '), texts, nodes }
  }

  return { render }
}

const SAMPLE_PROJECT = {
  id: 'p1',
  name: '霓虹雨夜短剧',
  genre: '悬疑短剧',
  aspectRatio: '16:9',
  resolvedProjectDir: '/Users/tester/dsh-media-workspace/neon',
  resolvedBreakdownDir: '/Users/tester/dsh-media-workspace/breakdowns/neon',
  counts: { breakdowns: 2, skills: 1, scripts: 1, storyboards: 1, assets: 4, generatedAssets: 2 },
}

function shellStates(activeTab) {
  return {
    MediaWorkbenchPage: [
      [activeTab, () => {}],
      [{ loading: false, projects: [SAMPLE_PROJECT], defaultBreakdownDir: '~/dsh-media-workspace/breakdowns', error: '' }, () => {}],
      ['p1', () => {}],
    ],
  }
}

test('renders all 7 module tabs and Models configuration screen with global paths', () => {
  const { render } = createHarness()
  const { text, nodes } = render(shellStates('models'))
  for (const label of [
    '媒体工作台', '1. 模型配置', '2. 项目设置', '3. 拉片', '4. 风格提炼', '5. 剧本创作', '6. 镜头拆分', '7. 资产创作',
    'Gemini Pro 拉片', 'gemini-2.5-pro', '已保存密钥', '新增模型', '拉片 MD 默认保存路径',
  ]) {
    assert.ok(text.includes(label), `Missing text: ${label}`)
  }
  assert.equal(nodes.some((n) => Object.hasOwn(n.props, 'dangerouslySetInnerHTML')), false)
})

test('renders Projects pipeline overview and Breakdown/Style/Script/Storyboard/Assets screens', () => {
  const { render } = createHarness()

  const projView = render(shellStates('projects'))
  assert.ok(projView.text.includes('霓虹雨夜短剧'))
  assert.ok(projView.text.includes('2 篇 MD'))
  assert.ok(projView.text.includes('2/4 已出图'))

  const bdView = render({
    ...shellStates('breakdown'),
    BreakdownTab: [
      [[{ id: 'b1', title: '第1集拉片', filePath: '/tmp/ep1.md', content: '# 拉片\n| 镜号 | 景别 |\n| --- | --- |\n| S01 | 特写 |' }], () => {}],
      ['b1', () => {}],
    ],
  })
  assert.ok(bdView.text.includes('视频拉片'))
  assert.ok(bdView.text.includes('MD 本地保存目录'))
  assert.ok(bdView.text.includes('/tmp/ep1.md'))
  assert.ok(bdView.nodes.some((n) => n.tag === 'table'))

  const styleView = render(shellStates('style'))
  assert.ok(styleView.text.includes('风格提炼与 Skill 制作'))
  assert.ok(styleView.text.includes('手动上传补充文档'))

  const scriptView = render(shellStates('script'))
  assert.ok(scriptView.text.includes('剧本创作'))
  assert.ok(scriptView.text.includes('选择风格 Skill'))

  const sbView = render(shellStates('storyboard'))
  assert.ok(sbView.text.includes('镜头拆分'))
  assert.ok(sbView.text.includes('开始镜头拆分'))

  const assetsView = render(shellStates('assets'))
  assert.ok(assetsView.text.includes('资产创作'))
  assert.ok(assetsView.text.includes('人物角色图'))
  assert.ok(assetsView.text.includes('角色三视图'))
  assert.ok(assetsView.text.includes('道具图'))
  assert.ok(assetsView.text.includes('场景图'))
})

test('uses DSH native Menu, Modal, and MarkdownText primitives when available', () => {
  const menuCalls = []
  const modalCalls = []
  const mdCalls = []
  const primitivesMock = {
    Menu: function MockMenu(props) { menuCalls.push(props); return { type: 'dsh-menu', props, children: [] } },
    Modal: function MockModal(props) { modalCalls.push(props); return { type: 'dsh-modal', props, children: [props.children] } },
    MarkdownText: function MockMd(props) { mdCalls.push(props); return { type: 'dsh-md', props, children: [props.text] } },
  }
  const { render } = createHarness({ primitivesMock })
  render({
    ...shellStates('breakdown'),
    BreakdownTab: [
      [[{ id: 'b1', title: '拉片1', filePath: '/tmp/a.md', content: '# 标题' }], () => {}],
      ['b1', () => {}],
    ],
  })
  assert.ok(menuCalls.length >= 4)
  assert.equal(mdCalls.length, 1)

  render({
    ...shellStates('models'),
    ModelsTab: [
      [{ open: true, editId: '' }, () => {}],
    ],
  })
  assert.equal(modalCalls.length, 1)
})

test('renders global background breakdown indicator and job queue in BreakdownTab', () => {
  const { render } = createHarness()
  const sampleJobs = [
    {
      id: 'job-1',
      projectId: 'p1',
      title: '第2集拉片',
      modelName: 'Gemini Pro 拉片',
      status: 'running',
      stage: 'analyzing',
      stageMessage: '正在等待 Gemini 返回拉片结果（后台运行中）…',
      startedAt: new Date(Date.now() - 12000).toISOString(),
      finishedAt: '',
      result: null,
      error: '',
    },
  ]
  const withJobs = (activeTab) => ({
    MediaWorkbenchPage: [
      [activeTab, () => {}],
      [{ loading: false, projects: [SAMPLE_PROJECT], defaultBreakdownDir: '~/dsh-media-workspace/breakdowns', error: '' }, () => {}],
      ['p1', () => {}],
      ['', () => {}],
      ['', () => {}],
      [{ scriptId: '', storyboardId: '' }, () => {}],
      [sampleJobs, () => {}],
    ],
  })

  // Even when user switched to Projects tab, header shows background breakdown indicator
  const projWithBg = render(withJobs('projects'))
  assert.ok(projWithBg.text.includes('后台拉片中 (1)'))

  // On Breakdown tab, background task queue shows live stage & cancel action
  const bdWithBg = render(withJobs('breakdown'))
  assert.ok(bdWithBg.text.includes('后台拉片任务 (1)'))
  assert.ok(bdWithBg.text.includes('第2集拉片'))
  assert.ok(bdWithBg.text.includes('正在等待 Gemini 返回拉片结果（后台运行中）…'))
  assert.ok(bdWithBg.text.includes('取消任务'))

  // Mixed background jobs across style, script, storyboard, and assets
  const multiJobs = [
    { id: 'j-style', type: 'style', projectId: 'p1', title: '霓虹风格Skill', modelName: 'Gemini Pro 拉片', status: 'running', stageMessage: '正在提炼风格 Skill…', startedAt: new Date().toISOString() },
    { id: 'j-script', type: 'script', projectId: 'p1', title: '雨夜列车剧本', modelName: 'Gemini Pro 拉片', status: 'running', stageMessage: '后台剧本创作已启动…', startedAt: new Date().toISOString() },
    { id: 'j-sb', type: 'storyboard', projectId: 'p1', title: '雨夜列车 · 镜头拆分', modelName: 'Gemini Pro 拉片', status: 'running', stageMessage: '后台镜头拆分已启动…', startedAt: new Date().toISOString() },
    { id: 'j-as', type: 'assets', projectId: 'p1', title: '批量资产出图（4 项）', modelName: 'GPT Image', status: 'running', stageMessage: '批量出图 (1/4)…', startedAt: new Date().toISOString() },
  ]
  const withMulti = (activeTab) => ({
    MediaWorkbenchPage: [
      [activeTab, () => {}],
      [{ loading: false, projects: [SAMPLE_PROJECT], defaultBreakdownDir: '~/dsh-media-workspace/breakdowns', error: '' }, () => {}],
      ['p1', () => {}],
      ['', () => {}],
      ['', () => {}],
      [{ scriptId: '', storyboardId: '' }, () => {}],
      [multiJobs, () => {}],
    ],
  })

  const styleBg = render(withMulti('style'))
  assert.ok(styleBg.text.includes('后台任务中 (4)'))
  assert.ok(styleBg.text.includes('后台风格提炼任务 (1)'))
  assert.ok(styleBg.text.includes('霓虹风格Skill'))

  const scriptBg = render(withMulti('script'))
  assert.ok(scriptBg.text.includes('后台剧本任务 (1)'))
  assert.ok(scriptBg.text.includes('雨夜列车剧本'))

  const sbBg = render(withMulti('storyboard'))
  assert.ok(sbBg.text.includes('后台镜头拆分任务 (1)'))
  assert.ok(sbBg.text.includes('雨夜列车 · 镜头拆分'))

  const assetsBg = render(withMulti('assets'))
  assert.ok(assetsBg.text.includes('后台资产任务 (1)'))
  assert.ok(assetsBg.text.includes('批量资产出图（4 项）'))
})
