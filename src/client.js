window.__ModuleLoader__.load({
  id: 'dsh-media-dashboard',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    let primitives = {}
    try {
      primitives = require('@deepseek-ai/dsh-client-ui-primitives') || {}
    } catch (_error) {
      primitives = {}
    }
    const DshMenu = typeof primitives.Menu === 'function' ? primitives.Menu : null
    const DshModal = typeof primitives.Modal === 'function' ? primitives.Modal : null
    const DshMarkdownText = typeof primitives.MarkdownText === 'function' ? primitives.MarkdownText : null

    const PACKAGE = 'dsh-media-dashboard'
    const ENTRY_ID = `${PACKAGE}:host`
    const PANEL_ID = `${PACKAGE}:panel`
    const RPC_CHANNEL = '/dsh-media-dashboard'
    const NS = 'dsh-media-dashboard'
    const CN = 'dsh-media-dashboard'

    const CHUNK_RAW_BYTES = 512 * 1024 // 512 KiB per RPC chunk

    const zh = {
      title: '媒体工作台',
      subtitle: '拉片 · 风格 Skill · 剧本 · 镜头拆分 · 美术资产',
      tabModels: '1. 模型配置',
      tabProjects: '2. 项目设置',
      tabBreakdown: '3. 拉片',
      tabStyle: '4. 风格提炼',
      tabScript: '5. 剧本创作',
      tabStoryboard: '6. 镜头拆分',
      tabAssets: '7. 资产创作',
      projectSelect: '切换当前项目',
      noProjectYet: '尚未创建项目',
      createProjectQuick: '新建项目',
      loadingConfig: '正在读取本机配置…',
      configUnavailable: '无法读取插件配置服务。',
      configReadonly: '当前配置为只读模式，无法保存模型配置。',
      hostNotLoaded: '媒体工作台后台服务尚未加载，请重启 DSH 后刷新重试。',
      rpcUnavailable: '当前连接不可用，无法访问媒体工作台后台服务。',
      save: '保存',
      saving: '保存中…',
      saved: '已保存',
      cancel: '取消',
      stop: '停止生成',
      close: '关闭',
      edit: '编辑',
      delete: '删除',
      confirmDelete: '确认删除',
      copy: '复制',
      copied: '已复制',
      copyPath: '复制路径',
      preview: '预览',
      sourceCode: '源码编辑',
      refresh: '刷新',
      add: '新增',
      selectModel: '选择模型',
      noModelsHint: '尚未配置模型，请先前往「1. 模型配置」添加并保存模型。',
      needProjectTitle: '请先创建或选择一个项目',
      needProjectDesc: '在「2. 项目设置」中创建项目后，即可进行拉片、风格提炼、剧本、分镜与资产创作。',
      goProjects: '前往项目设置',
      goModels: '前往模型配置',
      // Models
      modelsTitle: '自定义模型配置',
      modelsDesc: '支持自定义任意数量的文本、多模态（拉片）与图像生成模型。API Key 仅保存在本机凭据存储中，不会明文写入普通配置。',
      addModel: '新增模型',
      editModel: '编辑模型',
      duplicateModel: '复制配置',
      modelDisplayName: '显示名称',
      modelDisplayNamePlaceholder: '例如：Gemini 2.5 Pro 拉片 / GPT-Image-1',
      modelBaseUrl: 'API URL (Base URL)',
      modelBaseUrlPlaceholder: 'https://api.openai.com/v1',
      modelApiKey: 'API Key',
      modelApiKeyPlaceholder: '输入 API Key（本地模型可留空）',
      modelApiKeyEditPlaceholder: '留空保持原密钥不变，填写则替换',
      modelApiKeySet: '已保存密钥',
      modelApiKeyUnset: '未设置密钥',
      modelClearKey: '清除已保存密钥',
      modelNameLabel: '模型名称 (Model Name)',
      modelNamePlaceholder: '例如：gemini-2.5-pro / gpt-4o / gpt-image-1',
      modelFormat: 'API 协议格式',
      modelRole: '主要用途',
      modelTest: '测试连通',
      modelTesting: '测试中…',
      modelPresets: '快速填充常用协议',
      modelRequiredErr: '请填写 API URL 和模型名称。',
      modelEmpty: '还没有配置任何模型，点击「新增模型」开始配置。',
      globalPathsTitle: '本地存储路径设置',
      globalPathsDesc: '配置项目根目录、拉片 Markdown 默认保存目录与 DSH 全局 Skills 导出目录。',
      projectsRootDir: '项目工作区根目录',
      defaultBreakdownDir: '拉片 MD 默认保存路径',
      skillsExportDir: 'DSH 全局 Skills 导出目录',
      savePaths: '保存路径设置',
      // Projects
      projectsTitle: '项目设置与流水线总览',
      projectsDesc: '创建并管理媒体创作项目，配置各项目独立的本地拉片保存路径与默认模型。',
      projectFormNew: '创建新项目',
      projectFormEdit: '编辑项目设置',
      projectName: '项目名称',
      projectNamePlaceholder: '例如：雨夜侦探短剧 S1',
      projectGenre: '题材 / 媒介类型',
      projectGenrePlaceholder: '短剧 / 微电影 / 广告 TVC / 动画短片',
      projectAspect: '默认画幅比例',
      projectDesc: '项目简介 / 创作目标',
      projectDescPlaceholder: '简要说明项目定位、目标平台或核心风格方向…',
      projectVisualNotes: '视觉基调备注',
      projectVisualNotesPlaceholder: '例如：冷暖强对比、胶片颗粒、王家卫风格霓虹夜景…',
      projectBreakdownDir: '拉片 MD 本地保存路径（可配置）',
      projectBreakdownDirPlaceholder: '例如：~/dsh-media-workspace/breakdowns/my-project',
      projectDefaultBreakdownModel: '默认拉片模型',
      projectDefaultTextModel: '默认文本创作模型（提炼/剧本/分镜）',
      projectDefaultImageModel: '默认资产出图模型',
      projectDeleteFiles: '同时删除项目本地目录',
      pipelineOverview: '当前项目流水线进度',
      // Breakdown
      breakdownTitle: '视频拉片（生成本地 Markdown）',
      breakdownDesc: '上传一个或多个视频（每个视频生成一篇 MD）或指定本机路径，选择多模态模型自动拉片（同步分析叙事、逐镜分镜、视觉风格与影调），结果保存到可配置的本地路径。',
      videoSourceUpload: '上传视频文件',
      videoSourceLocal: '本机视频路径',
      pickVideoFile: '选择视频文件（可多选，支持 MP4 / MOV / WebM）',
      localVideoPathPlaceholder: '输入本机绝对路径，例如：~/Movies/sample.mp4',
      videoInputMode: '视频输入模式',
      modeAuto: '自动（Gemini 原生视频 / OpenAI 自动抽帧）',
      modeNativeVideo: '原生视频直传（Gemini / 支持 video_url 的网关）',
      modeKeyframes: '浏览器自动抽帧（通用视觉模型，无需 ffmpeg）',
      keyframeCount: '抽帧数量',
      extractingFrames: '正在从视频提取关键帧…',
      uploadingVideo: '正在上传视频至本机服务…',
      analyzingVideo: '正在调用模型拉片，请稍候…',
      submittingBreakdown: '正在准备视频并提交后台…',
      breakdownSubmittedNotice: '已转入后台拉片，可自由切换页面或继续提交其他视频。',
      breakdownJobsTitle: '后台拉片任务',
      breakdownRunningBadge: '后台拉片中',
      bgTasksRunningBadge: '后台任务中',
      styleRunningBadge: '后台提炼中',
      scriptRunningBadge: '后台写剧本中',
      storyboardRunningBadge: '后台拆镜中',
      assetsRunningBadge: '后台资产任务中',
      styleJobsTitle: '后台风格提炼任务',
      scriptJobsTitle: '后台剧本任务',
      storyboardJobsTitle: '后台镜头拆分任务',
      assetsJobsTitle: '后台资产任务',
      styleSubmittedNotice: '已转入后台提炼风格 Skill，可自由切换页面或继续其他操作。',
      scriptSubmittedNotice: '已转入后台创作剧本，可自由切换页面或继续其他操作。',
      reviseSubmittedNotice: '已转入后台润色修改剧本，可自由切换页面。',
      storyboardSubmittedNotice: '已转入后台拆分镜头，可自由切换页面或继续其他操作。',
      extractAssetsSubmittedNotice: '已转入后台提取美术资产，可自由切换页面。',
      genImageSubmittedNotice: '已转入后台出图，生成完成后将自动显示在画廊中。',
      batchGenSubmittedNotice: '批量出图已转入后台执行，每完成一张会自动刷新展示。',
      submittingTask: '正在提交后台…',
      jobRunningBg: '后台生成中…',
      jobRunning: '后台执行中',
      jobCompleted: '已完成',
      jobFailed: '失败',
      jobCancelled: '已取消',
      jobCancel: '取消任务',
      jobDismiss: '移除',
      jobClearFinished: '清空已结束',
      jobViewResult: '查看文档',
      jobElapsed: '已耗时',
      breakdownPreset: '拉片模板',
      breakdownOutputDir: 'MD 本地保存目录（可配置）',
      breakdownFileName: '自定义文件名（可选）',
      breakdownFileNamePlaceholder: '留空将按时间与视频名自动生成 .md',
      breakdownCustomPrompt: '补充拉片要求（可选）',
      breakdownCustomPromptPlaceholder: '例如：重点拆解前 15 秒钩子设计、转场手法、画面风格与影调光比…',
      startBreakdown: '开始拉片（后台执行）',
      importMarkdown: '导入已有 MD',
      breakdownListTitle: '已保存拉片文档',
      breakdownEmpty: '当前项目暂无拉片文档。上传视频开始拉片，或导入本地 MD 文档。',
      breakdownBatchPartial: '批量拉片部分完成',
      savedLocalPath: '本地保存路径',
      nextToStyle: '前往风格提炼 →',
      // Style Skill
      styleTitle: '风格提炼与 Skill 制作',
      styleDesc: '勾选上一步拉片文档集合（和/或手动上传参考文档），总结核心视听叙事规则并生成可复用的风格 Skill。',
      selectBreakdowns: '选择拉片文档集合',
      selectAll: '全选',
      clearAll: '清空',
      uploadExtraDocs: '手动上传补充文档 (.md / .txt)',
      skillNameLabel: 'Skill 名称',
      skillNamePlaceholder: '例如：赛博悬疑快节奏短剧风格',
      styleFocusLabel: '提炼侧重点（可选）',
      styleFocusPlaceholder: '例如：强调快节奏反转公式、冷蓝霓虹光影与克制台词风格…',
      exportToDshSkill: '同时导出至 DSH 全局 Skills 目录（SKILL.md）',
      startDistill: '开始提炼风格 Skill',
      distilling: '正在提炼风格 Skill…',
      skillListTitle: '风格 Skill 库',
      skillScopeProject: '项目 Skill',
      skillScopeGlobal: 'DSH 全局',
      skillExportedTag: '已导出至 DSH',
      exportNow: '导出到 DSH Skills',
      nextToScript: '用此 Skill 创作剧本 →',
      skillEmpty: '暂无风格 Skill。勾选拉片文档或上传文档开始提炼。',
      // Script
      scriptTitle: '剧本创作',
      scriptDesc: '输入你的核心故事构思，绑定对应风格 Skill，由模型生成包含人物视觉特征、关键场景道具与完整分场的剧本。',
      chooseSkill: '选择风格 Skill',
      noSkillOption: '不使用风格 Skill（自由创作）',
      scriptNameLabel: '剧本标题',
      scriptNamePlaceholder: '例如：消失的第七节车厢',
      scriptConceptLabel: '核心构思 / 故事创意',
      scriptConceptPlaceholder: '描述你的故事灵感、核心冲突、主角目标、反转设定或情绪主题…',
      scriptDurationLabel: '目标时长 / 篇幅',
      scriptDurationPlaceholder: '例如：单集2分钟短剧 / 共8集、每集1.5分钟 / 3分钟微电影',
      scriptModeAuto: '简易模式（AI 全自动）',
      scriptModeCustom: '高级模式（自定义构思）',
      scriptAutoHint: '由风格 Skill 自动决定剧名、集数、每集时长与故事构思',
      scriptCharsHintLabel: '主要角色提示（可选）',
      scriptCharsHintPlaceholder: '例如：女主林知夏（冷静法医）、男主周沉（落魄摄影师）…',
      scriptExtraLabel: '额外要求（可选）',
      generateScript: '创作剧本',
      generatingScript: '正在创作剧本…',
      scriptListTitle: '项目剧本列表',
      scriptEmpty: '暂无剧本。输入构思并选择风格 Skill 开始创作。',
      revisePlaceholder: '输入修改意见，例如：加强开头3秒冲突、压缩第二场对白并增加雨夜视觉细节…',
      reviseBtn: 'AI 润色修改',
      revising: '正在润色修改…',
      nextToStoryboard: '发送到镜头拆分 →',
      // Storyboard
      storyboardTitle: '镜头拆分',
      storyboardDesc: '基于剧本自动拆分详细分镜表（镜号、景别、机位运镜、画面描述、光影色彩、台词音效、出场角色与道具及出图 Prompt）。',
      chooseScript: '选择剧本',
      customScriptOption: '手动输入剧本文本',
      storyboardGranularity: '拆分粒度',
      granularityStandard: '标准制作分镜',
      granularityDetailed: '电影级精细分镜',
      granularityCompact: '精简核心分镜',
      storyboardExtra: '分镜补充要求（可选）',
      generateStoryboard: '开始镜头拆分',
      generatingStoryboard: '正在拆分镜头…',
      storyboardListTitle: '已保存分镜表',
      storyboardEmpty: '暂无镜头拆分记录。选择剧本开始自动拆分。',
      viewCards: '分镜表格视图',
      viewMarkdown: 'Markdown 视图',
      addShot: '新增镜头',
      saveShots: '保存分镜修改',
      nextToAssets: '提取并创作美术资产 →',
      // Assets
      assetsTitle: '资产创作（角色图 · 三视图 · 道具图 · 场景图）',
      assetsDesc: '结合剧本与镜头拆分自动提取角色、三视图、道具、场景等资产设定与 Prompt，支持参考图一致性出图与本地归档。',
      extractAssetsBtn: '智能提取资产清单',
      extractingAssets: '正在分析剧本与分镜提取资产…',
      addAssetManual: '手动新增资产',
      assetCategoriesPick: '提取类别',
      catAll: '全部',
      catCharacter: '人物角色图',
      catTurnaround: '角色三视图',
      catProp: '道具图',
      catScene: '场景图',
      catStoryboard: '分镜参考图',
      catOther: '其他资产',
      imageModelLabel: '生图模型',
      imageSizeLabel: '输出尺寸',
      imageQualityLabel: '渲染质量',
      batchGenerate: '批量生成未出图资产',
      batchGenerating: '批量生成中',
      generateOne: '生成图片',
      regenerateOne: '重新生成',
      generatingImg: '正在生成图片…',
      referenceImageLabel: '参考图（用于三视图/角色一致性，可选）',
      noReference: '不使用参考图',
      uploadRefImage: '上传本地参考图',
      assetName: '资产名称',
      assetCategory: '资产类别',
      assetAspect: '建议画幅',
      assetDescLabel: '中文设定说明',
      assetPromptLabel: '绘图 Prompt',
      assetNegPromptLabel: '反向提示词 (Negative Prompt)',
      assetsEmpty: '暂无美术资产。选择剧本和镜头拆分点击「智能提取资产清单」，或手动新增资产。',
      takesHistory: '历史版本',
      copyCode: '复制代码',
      footnotes: '注释',
    }

    const en = {
      title: 'Media Workbench',
      subtitle: 'Breakdown · Style Skill · Script · Shots · Visual Assets',
      tabModels: '1. Models',
      tabProjects: '2. Projects',
      tabBreakdown: '3. Breakdown',
      tabStyle: '4. Style Skill',
      tabScript: '5. Script',
      tabStoryboard: '6. Shots',
      tabAssets: '7. Assets',
      projectSelect: 'Active project',
      noProjectYet: 'No project yet',
      createProjectQuick: 'New project',
      loadingConfig: 'Loading local configuration…',
      configUnavailable: 'Plugin configuration service is unavailable.',
      configReadonly: 'Configuration is read-only; model edits cannot be saved.',
      hostNotLoaded: 'Media workbench background service is not loaded. Restart DSH and refresh.',
      rpcUnavailable: 'Connection unavailable; cannot reach Media Workbench host service.',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved',
      cancel: 'Cancel',
      stop: 'Stop',
      close: 'Close',
      edit: 'Edit',
      delete: 'Delete',
      confirmDelete: 'Confirm delete',
      copy: 'Copy',
      copied: 'Copied',
      copyPath: 'Copy path',
      preview: 'Preview',
      sourceCode: 'Edit Markdown',
      refresh: 'Refresh',
      add: 'Add',
      selectModel: 'Select model',
      noModelsHint: 'No models configured yet. Go to "1. Models" to add one first.',
      needProjectTitle: 'Create or select a project first',
      needProjectDesc: 'Create a project in "2. Projects" to run the media production pipeline.',
      goProjects: 'Go to Projects',
      goModels: 'Go to Models',
      modelsTitle: 'Custom Model Configuration',
      modelsDesc: 'Configure unlimited custom text, multimodal (video breakdown), and image models. API keys stay securely in local credential storage.',
      addModel: 'Add Model',
      editModel: 'Edit Model',
      duplicateModel: 'Duplicate',
      modelDisplayName: 'Display Name',
      modelDisplayNamePlaceholder: 'e.g. Gemini 2.5 Pro / GPT-Image-1',
      modelBaseUrl: 'API Base URL',
      modelBaseUrlPlaceholder: 'https://api.openai.com/v1',
      modelApiKey: 'API Key',
      modelApiKeyPlaceholder: 'Enter API Key (optional for local models)',
      modelApiKeyEditPlaceholder: 'Leave blank to keep existing key',
      modelApiKeySet: 'Key saved',
      modelApiKeyUnset: 'No key',
      modelClearKey: 'Clear stored key',
      modelNameLabel: 'Model Name',
      modelNamePlaceholder: 'e.g. gemini-2.5-pro / gpt-4o / gpt-image-1',
      modelFormat: 'API Format',
      modelRole: 'Primary Role',
      modelTest: 'Test',
      modelTesting: 'Testing…',
      modelPresets: 'Quick presets',
      modelRequiredErr: 'API URL and Model Name are required.',
      modelEmpty: 'No models configured yet. Click "Add Model" to begin.',
      globalPathsTitle: 'Local Storage Paths',
      globalPathsDesc: 'Configure default workspace root, breakdown Markdown directory, and DSH global skills export directory.',
      projectsRootDir: 'Projects root directory',
      defaultBreakdownDir: 'Default breakdown Markdown directory',
      skillsExportDir: 'DSH global skills export directory',
      savePaths: 'Save paths',
      projectsTitle: 'Project Settings & Pipeline',
      projectsDesc: 'Create and manage media production projects with per-project breakdown save paths and default models.',
      projectFormNew: 'Create Project',
      projectFormEdit: 'Edit Project',
      projectName: 'Project Name',
      projectNamePlaceholder: 'e.g. Neon Rain Detective Ep.1',
      projectGenre: 'Genre / Format',
      projectGenrePlaceholder: 'Short Drama / Short Film / Commercial / Animation',
      projectAspect: 'Default Aspect Ratio',
      projectDesc: 'Description / Creative Brief',
      projectDescPlaceholder: 'Brief overview of story goals and visual direction…',
      projectVisualNotes: 'Visual Style Notes',
      projectVisualNotesPlaceholder: 'e.g. High-contrast cyan/amber, 35mm grain…',
      projectBreakdownDir: 'Breakdown Markdown Save Directory',
      projectBreakdownDirPlaceholder: 'e.g. ~/dsh-media-workspace/breakdowns/my-project',
      projectDefaultBreakdownModel: 'Default Breakdown Model',
      projectDefaultTextModel: 'Default Text Model (Style/Script/Shots)',
      projectDefaultImageModel: 'Default Image Model',
      projectDeleteFiles: 'Also delete local project folder',
      pipelineOverview: 'Current Project Pipeline',
      breakdownTitle: 'Video Breakdown (Save Local Markdown)',
      breakdownDesc: 'Upload one or more videos (one Markdown doc per video) or provide a local path, pick a model to break down shots alongside visual style and lighting tone, and save results to your configured local folder.',
      videoSourceUpload: 'Upload Video',
      videoSourceLocal: 'Local Video Path',
      pickVideoFile: 'Choose video files (multi-select, MP4 / MOV / WebM)',
      localVideoPathPlaceholder: 'Absolute local path, e.g. ~/Movies/sample.mp4',
      videoInputMode: 'Video Input Mode',
      modeAuto: 'Auto (Gemini native video / OpenAI browser keyframes)',
      modeNativeVideo: 'Native Video (Gemini / video_url gateways)',
      modeKeyframes: 'Browser Keyframes (universal vision models, no ffmpeg needed)',
      keyframeCount: 'Keyframe count',
      extractingFrames: 'Extracting keyframes from video…',
      uploadingVideo: 'Uploading video to local host…',
      analyzingVideo: 'Running AI video breakdown…',
      submittingBreakdown: 'Preparing video for background job…',
      breakdownSubmittedNotice: 'Submitted to background. You can freely switch tabs or queue another video.',
      breakdownJobsTitle: 'Background Breakdown Tasks',
      breakdownRunningBadge: 'Breakdown running',
      bgTasksRunningBadge: 'Background tasks',
      styleRunningBadge: 'Style distilling',
      scriptRunningBadge: 'Script running',
      storyboardRunningBadge: 'Shots running',
      assetsRunningBadge: 'Assets running',
      styleJobsTitle: 'Background Style Tasks',
      scriptJobsTitle: 'Background Script Tasks',
      storyboardJobsTitle: 'Background Shot Tasks',
      assetsJobsTitle: 'Background Asset Tasks',
      styleSubmittedNotice: 'Style distillation started in background. You can freely switch tabs.',
      scriptSubmittedNotice: 'Script generation started in background. You can freely switch tabs.',
      reviseSubmittedNotice: 'Script revision started in background. You can freely switch tabs.',
      storyboardSubmittedNotice: 'Shot breakdown started in background. You can freely switch tabs.',
      extractAssetsSubmittedNotice: 'Asset extraction started in background. You can freely switch tabs.',
      genImageSubmittedNotice: 'Image generation started in background and will appear automatically.',
      batchGenSubmittedNotice: 'Batch image generation started in background; images appear as each finishes.',
      submittingTask: 'Submitting…',
      jobRunningBg: 'Generating in bg…',
      jobRunning: 'Running',
      jobCompleted: 'Completed',
      jobFailed: 'Failed',
      jobCancelled: 'Cancelled',
      jobCancel: 'Cancel',
      jobDismiss: 'Dismiss',
      jobClearFinished: 'Clear finished',
      jobViewResult: 'View Doc',
      jobElapsed: 'Elapsed',
      breakdownPreset: 'Breakdown Preset',
      breakdownOutputDir: 'Local Save Directory (Configurable)',
      breakdownFileName: 'Custom Filename (optional)',
      breakdownFileNamePlaceholder: 'Auto-generated .md if blank',
      breakdownCustomPrompt: 'Extra Instructions (optional)',
      breakdownCustomPromptPlaceholder: 'Focus on hook pacing, visual style, lighting tone & contrast, transitions…',
      startBreakdown: 'Run Breakdown (Background)',
      importMarkdown: 'Import MD',
      breakdownListTitle: 'Saved Breakdowns',
      breakdownEmpty: 'No breakdowns yet. Upload a video or import an existing Markdown file.',
      breakdownBatchPartial: 'Batch breakdown partially completed',
      savedLocalPath: 'Saved Path',
      nextToStyle: 'Go to Style Distillation →',
      styleTitle: 'Style Distillation & Skill Builder',
      styleDesc: 'Select breakdown documents (and/or upload extra Markdown files) to distill a reusable Style Skill.',
      selectBreakdowns: 'Select Breakdown Documents',
      selectAll: 'Select all',
      clearAll: 'Clear',
      uploadExtraDocs: 'Upload Manual Documents (.md / .txt)',
      skillNameLabel: 'Skill Name',
      skillNamePlaceholder: 'e.g. Noir Fast-Paced Short Drama Style',
      styleFocusLabel: 'Distillation Focus (optional)',
      styleFocusPlaceholder: 'Emphasize hook pacing, color palette, dialogue cadence…',
      exportToDshSkill: 'Also export to DSH global skills directory (SKILL.md)',
      startDistill: 'Distill Style Skill',
      distilling: 'Distilling Style Skill…',
      skillListTitle: 'Style Skills Library',
      skillScopeProject: 'Project',
      skillScopeGlobal: 'DSH Global',
      skillExportedTag: 'Exported to DSH',
      exportNow: 'Export to DSH Skills',
      nextToScript: 'Write Script with Skill →',
      skillEmpty: 'No style skills yet. Select breakdowns or upload documents to distill one.',
      scriptTitle: 'Script Writing',
      scriptDesc: 'Turn your concept into a full production-ready script guided by your chosen Style Skill.',
      chooseSkill: 'Style Skill',
      noSkillOption: 'No Style Skill (Freeform)',
      scriptNameLabel: 'Script Title',
      scriptNamePlaceholder: 'e.g. The Missing Seventh Car',
      scriptConceptLabel: 'Story Concept / Premise',
      scriptConceptPlaceholder: 'Describe your idea, characters, conflict, twists…',
      scriptDurationLabel: 'Target Duration',
      scriptDurationPlaceholder: 'e.g. single 2-min episode / 8 eps × 1.5 min / 3-min short film',
      scriptModeAuto: 'Simple (AI Auto)',
      scriptModeCustom: 'Advanced (Custom)',
      scriptAutoHint: 'Style Skill decides title, episode count, per-episode duration and story',
      scriptCharsHintLabel: 'Character Hints (optional)',
      scriptCharsHintPlaceholder: 'Brief notes on key characters…',
      scriptExtraLabel: 'Extra Requirements (optional)',
      generateScript: 'Generate Script',
      generatingScript: 'Writing script…',
      scriptListTitle: 'Project Scripts',
      scriptEmpty: 'No scripts yet. Enter your concept and select a Style Skill.',
      revisePlaceholder: 'Enter revision feedback to refine this script…',
      reviseBtn: 'AI Revise',
      revising: 'Revising…',
      nextToStoryboard: 'Send to Shot Breakdown →',
      storyboardTitle: 'Shot Breakdown',
      storyboardDesc: 'Break your script into detailed shots with framing, camera movement, lighting, audio, entities, and image prompts.',
      chooseScript: 'Select Script',
      customScriptOption: 'Custom Script Input',
      storyboardGranularity: 'Detail Level',
      granularityStandard: 'Standard Production',
      granularityDetailed: 'Detailed Cinematic',
      granularityCompact: 'Compact Key Shots',
      storyboardExtra: 'Extra Shot Notes (optional)',
      generateStoryboard: 'Generate Shot Breakdown',
      generatingStoryboard: 'Breaking down shots…',
      storyboardListTitle: 'Saved Shot Lists',
      storyboardEmpty: 'No shot breakdowns yet. Select a script to generate one.',
      viewCards: 'Shot Table',
      viewMarkdown: 'Markdown',
      addShot: 'Add Shot',
      saveShots: 'Save Shot Changes',
      nextToAssets: 'Extract & Create Visual Assets →',
      assetsTitle: 'Visual Asset Creation (Characters · Turnarounds · Props · Scenes)',
      assetsDesc: 'Extract character portraits, 3-view turnaround sheets, props, and scenes from your script and shot breakdown, then generate consistent artwork.',
      extractAssetsBtn: 'Auto-Extract Asset List',
      extractingAssets: 'Extracting assets from script & shots…',
      addAssetManual: 'Add Custom Asset',
      assetCategoriesPick: 'Categories',
      catAll: 'All',
      catCharacter: 'Character',
      catTurnaround: '3-View Turnaround',
      catProp: 'Prop',
      catScene: 'Scene',
      catStoryboard: 'Storyboard Ref',
      catOther: 'Other',
      imageModelLabel: 'Image Model',
      imageSizeLabel: 'Size',
      imageQualityLabel: 'Quality',
      batchGenerate: 'Batch Generate Pending',
      batchGenerating: 'Generating batch',
      generateOne: 'Generate Image',
      regenerateOne: 'Regenerate',
      generatingImg: 'Generating image…',
      referenceImageLabel: 'Reference Image (for character / 3-view consistency)',
      noReference: 'No reference image',
      uploadRefImage: 'Upload reference',
      assetName: 'Asset Name',
      assetCategory: 'Category',
      assetAspect: 'Aspect Ratio',
      assetDescLabel: 'Design Description',
      assetPromptLabel: 'Image Generation Prompt',
      assetNegPromptLabel: 'Negative Prompt',
      assetsEmpty: 'No visual assets yet. Extract from script & shot breakdown or add one manually.',
      takesHistory: 'Generated Takes',
      copyCode: 'Copy code',
      footnotes: 'Footnotes',
    }

    const API_FORMAT_OPTIONS = [
      { value: 'openai-chat', label: 'OpenAI Chat 兼容 (/chat/completions)' },
      { value: 'gemini', label: 'Google Gemini 原生 (视频/文本 generateContent)' },
      { value: 'anthropic', label: 'Anthropic Messages (/messages)' },
      { value: 'openai-images', label: 'OpenAI Images 生图 (/images/generations)' },
      { value: 'xai-images', label: 'xAI Grok Images 生图 (/images/generations)' },
      { value: 'gemini-image', label: 'Gemini / Imagen 生图 (Nano Banana)' },
      { value: 'openai-chat-image', label: 'OpenAI Chat 生图网关 (/chat/completions)' },
    ]

    const ROLE_OPTIONS = [
      { value: 'multimodal', label: '多模态（拉片 + 文本）' },
      { value: 'text', label: '文本推理（提炼 / 剧本 / 镜头拆分）' },
      { value: 'image', label: '图像生成（资产创作）' },
    ]

    const MODEL_PRESETS = [
      { label: 'Gemini 原生', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', apiFormat: 'gemini', role: 'multimodal', modelName: 'gemini-2.5-pro' },
      { label: 'OpenAI 兼容', baseUrl: 'https://api.openai.com/v1', apiFormat: 'openai-chat', role: 'multimodal', modelName: 'gpt-4o' },
      { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', apiFormat: 'openai-chat', role: 'text', modelName: 'deepseek-chat' },
      { label: '火山方舟', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', apiFormat: 'openai-chat', role: 'multimodal', modelName: 'doubao-seed-2-1-turbo-260628' },
      { label: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', apiFormat: 'anthropic', role: 'text', modelName: 'claude-sonnet-4-5' },
      { label: 'OpenAI 生图', baseUrl: 'https://api.openai.com/v1', apiFormat: 'openai-images', role: 'image', modelName: 'gpt-image-1' },
      { label: 'Gemini 生图', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', apiFormat: 'gemini-image', role: 'image', modelName: 'gemini-2.5-flash-image-preview' },
      { label: '本地 Ollama', baseUrl: 'http://127.0.0.1:11434/v1', apiFormat: 'openai-chat', role: 'text', modelName: 'qwen2.5:14b' },
    ]

    const ASPECT_OPTIONS = [
      { value: '16:9', label: '16:9（横屏影视）' },
      { value: '9:16', label: '9:16（竖屏短剧）' },
      { value: '2.39:1', label: '2.39:1（电影宽银幕）' },
      { value: '4:3', label: '4:3（复古胶片）' },
      { value: '1:1', label: '1:1（方形设定）' },
      { value: '3:2', label: '3:2（三视图横幅）' },
      { value: '2:3', label: '2:3（竖版人设）' },
    ]

    const BREAKDOWN_PRESET_OPTIONS = [
      { value: 'film', label: '电影 / 微电影专业拉片' },
      { value: 'short-drama', label: '短剧 / 爆款短视频拆解' },
      { value: 'commercial', label: '广告 / TVC 创意拆解' },
      { value: 'animation', label: '动画 / 二次元分镜拆解' },
    ]

    function modelApiKeyRef(id) {
      return `DSH_MEDIA_WORKBENCH_MODEL_${String(id || '').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase()}`
    }

    function createClientId() {
      if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
      return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    }

    function ClapperboardIcon({ size = 20 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('rect', { x: 3, y: 5, width: 18, height: 14, rx: 2.5 }),
      h('path', { d: 'M3 9.5h18M8 5l2.2 4.5M14 5l2.2 4.5' }),
      h('path', { d: 'M10.5 12.2l4.5 2.5-4.5 2.5v-5Z' }))
    }

    function ChevronDownIcon({ open = false }) {
      return h('svg', {
        width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
        className: `${CN}__chevron ${open ? 'is-open' : ''}`.trim(),
      }, h('path', { d: 'm4 6 4 4 4-4' }))
    }

    function CloseIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
        'aria-hidden': true,
      }, h('path', { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9' }))
    }

    function optionId(value) {
      if (value && typeof value === 'object') return String(value.id ?? value.value ?? '')
      return value === undefined || value === null ? '' : String(value)
    }

    function NativeSelect({ id, value, options, onChange, disabled = false, ariaLabel, placeholder = '', className = '' }) {
      const [open, setOpen] = React.useState(false)
      const list = Array.isArray(options) ? options : []
      const selected = optionId(value)
      const current = list.find((item) => optionId(item.value ?? item.id) === selected) || list[0]
      const displayLabel = current?.label ?? placeholder
      const isDisabled = disabled || list.length === 0

      if (DshMenu) {
        return h(DshMenu, {
          open: open && !isDisabled,
          onClose: () => setOpen(false),
          items: list.map((item) => ({ id: optionId(item.value ?? item.id), label: item.label })),
          selectedId: selected,
          onSelect: (picked) => {
            setOpen(false)
            if (isDisabled) return
            const next = optionId(picked)
            if (next !== selected) onChange(next)
          },
          align: 'start',
          portal: true,
          dense: true,
          listClassName: `${CN}__selectMenu`,
          anchor: h('button', {
            type: 'button',
            id,
            role: 'combobox',
            className: `${CN}__selectTrigger ${open && !isDisabled ? 'is-open' : ''} ${className}`.trim(),
            disabled: isDisabled,
            'aria-haspopup': 'menu',
            'aria-expanded': open && !isDisabled,
            'aria-label': ariaLabel,
            title: displayLabel || ariaLabel || '',
            onClick: () => { if (!isDisabled) setOpen((prev) => !prev) },
          },
          h('span', { className: `${CN}__selectLabel` }, displayLabel),
          h(ChevronDownIcon, { open: open && !isDisabled })),
        })
      }

      return h('select', {
        id,
        className: `${CN}__selectFallback ${className}`.trim(),
        value: selected,
        disabled: isDisabled,
        'aria-label': ariaLabel,
        onChange: (event) => onChange(event.target.value),
      }, list.map((item) => {
        const val = optionId(item.value ?? item.id)
        return h('option', { key: val, value: val }, item.label)
      }))
    }

    function DialogModal({ open, title, closeLabel, onClose, footer, className = '', children }) {
      React.useEffect(() => {
        if (!open || DshModal || typeof window === 'undefined') return
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onClose()
          }
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [open, onClose])

      if (!open) return null
      if (DshModal) {
        return h(DshModal, {
          open: true,
          className: `${CN}__modal ${className}`.trim(),
          title,
          closeLabel,
          onClose,
          footer,
        }, children)
      }
      return h('div', { className: `${CN}__modalBackdrop`, role: 'presentation', onClick: onClose },
        h('div', {
          className: `${CN}__modalDialog ${className}`.trim(),
          role: 'dialog',
          'aria-modal': true,
          'aria-label': typeof title === 'string' ? title : undefined,
          onClick: (event) => event.stopPropagation(),
        },
        h('div', { className: `${CN}__modalHeader` },
          h('h2', { className: `${CN}__modalTitle` }, title),
          h('button', {
            type: 'button',
            className: `${CN}__iconButton`,
            onClick: onClose,
            'aria-label': closeLabel,
          }, h(CloseIcon)),
        ),
        h('div', { className: `${CN}__modalBody` }, children),
        footer && h('div', { className: `${CN}__modalFooter` }, footer)),
      )
    }

    async function callRpc(rpc, endpoint, payload = {}, signal) {
      if (!rpc || typeof rpc.call !== 'function') {
        const err = new Error('rpc-unavailable')
        err.code = 'rpc-unavailable'
        throw err
      }
      let result
      try {
        result = await rpc.call(RPC_CHANNEL, endpoint, payload, signal)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (/transport failure/i.test(message) && /HTTP\s+(404|405)\b/.test(message)) {
          const hint = new Error('host-not-loaded')
          hint.code = 'host-not-loaded'
          throw hint
        }
        throw error
      }
      if (!result?.ok) {
        const err = new Error(result?.error?.message || '请求失败')
        err.code = result?.error?.code || 'internal'
        throw err
      }
      return result.value
    }

    function formatErrorMessage(t, error) {
      if (error?.code === 'host-not-loaded') return t('hostNotLoaded')
      if (error?.code === 'rpc-unavailable') return t('rpcUnavailable')
      return error instanceof Error && error.message ? error.message : String(error || '请求失败')
    }

    function formatDate(value) {
      if (!value) return '—'
      const d = new Date(value)
      if (Number.isNaN(d.getTime())) return '—'
      return new Intl.DateTimeFormat(undefined, {
        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
      }).format(d)
    }

    function formatDuration(sec) {
      const s = Math.max(0, Math.round(Number(sec) || 0))
      const m = Math.floor(s / 60)
      const r = s % 60
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    }

    function formatElapsed(startedAt, finishedAt, nowMs = Date.now()) {
      const start = startedAt ? Date.parse(startedAt) : NaN
      if (Number.isNaN(start)) return '00:00'
      const end = finishedAt ? Date.parse(finishedAt) : nowMs
      const sec = Math.max(0, Math.floor(((Number.isNaN(end) ? nowMs : end) - start) / 1000))
      return formatDuration(sec)
    }

    function BackgroundJobsPanel({
      t,
      title,
      jobs = [],
      nowTs = Date.now(),
      onCancelJob,
      onDismissJob,
      onClearFinished,
      onViewResult,
    }) {
      if (!Array.isArray(jobs) || jobs.length === 0) return null
      const hasFinished = jobs.some((j) => j.status !== 'running')
      const statusLabel = (status) => {
        if (status === 'running') return t('jobRunning')
        if (status === 'completed') return t('jobCompleted')
        if (status === 'failed') return t('jobFailed')
        return t('jobCancelled')
      }

      return h('div', { className: `${CN}__panel` },
        h('div', { className: `${CN}__rowBetween` },
          h('h3', { className: `${CN}__panelTitle` }, `${title} (${jobs.length})`),
          hasFinished && typeof onClearFinished === 'function' && h('button', {
            type: 'button',
            className: `${CN}__button ${CN}__buttonSm`,
            onClick: onClearFinished,
          }, t('jobClearFinished')),
        ),
        h('div', { className: `${CN}__jobList` }, jobs.map((job) => {
          const isRunning = job.status === 'running'
          const badgeClass = isRunning
            ? `${CN}__badge ${CN}__badgeActive`
            : job.status === 'completed'
              ? `${CN}__badge ${CN}__badgeDone`
              : job.status === 'failed'
                ? `${CN}__badge ${CN}__badgeError`
                : `${CN}__badge`
          const canView = job.status === 'completed'
            && typeof onViewResult === 'function'
            && Boolean(job.result?.id || job.result?.assetId)
          return h('div', { key: job.id, className: `${CN}__jobRow ${isRunning ? 'is-running' : ''}` },
            h('div', { className: `${CN}__jobMain` },
              h('div', { className: `${CN}__cardTitleRow` },
                isRunning && h('span', { className: `${CN}__pulseDot`, 'aria-hidden': true }),
                h('strong', { className: `${CN}__cardTitle` }, job.title || job.videoName || title),
                h('span', { className: badgeClass }, statusLabel(job.status)),
                job.modelName && h('span', { className: `${CN}__badge` }, job.modelName),
                job.meta?.skillName && h('span', { className: `${CN}__badge ${CN}__badgeActive}` }, `风格：${job.meta.skillName}`),
              ),
              h('div', { className: `${CN}__jobMeta` },
                h('span', null, job.stageMessage || (isRunning ? t('jobRunningBg') : '')),
                h('span', null, `${t('jobElapsed')} ${formatElapsed(job.startedAt || job.createdAt, job.finishedAt, nowTs)}`),
              ),
              job.error && h('p', { className: `${CN}__error`, role: 'alert' }, job.error),
              job.result?.filePath && h('div', { className: `${CN}__pathRow` },
                h('code', { className: `${CN}__pathCode` }, job.result.filePath),
              ),
            ),
            h('div', { className: `${CN}__rowActions` },
              isRunning && typeof onCancelJob === 'function' && h('button', {
                type: 'button',
                className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`,
                onClick: () => onCancelJob(job.id),
              }, t('jobCancel')),
              canView && h('button', {
                type: 'button',
                className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`,
                onClick: () => onViewResult(job),
              }, t('jobViewResult')),
              !isRunning && typeof onDismissJob === 'function' && h('button', {
                type: 'button',
                className: `${CN}__button ${CN}__buttonSm`,
                onClick: () => onDismissJob(job.id),
              }, t('jobDismiss')),
            ),
          )
        })),
      )
    }

    function copyText(text) {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        return Promise.reject(new Error('clipboard unavailable'))
      }
      return navigator.clipboard.writeText(String(text || ''))
    }

    function bytesToBase64(uint8) {
      let binary = ''
      const chunk = 0x8000
      for (let i = 0; i < uint8.length; i += chunk) {
        binary += String.fromCharCode.apply(null, uint8.subarray(i, i + chunk))
      }
      return btoa(binary)
    }

    /** Extract evenly spaced JPEG keyframes using browser HTML5 <video> + <canvas> (zero ffmpeg required). */
    async function extractBrowserKeyframes(file, frameCount = 12, onProgress) {
      if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
        return { durationSec: 0, frames: [] }
      }
      const objectUrl = URL.createObjectURL(file)
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      video.preload = 'auto'
      video.src = objectUrl

      try {
        await new Promise((resolve, reject) => {
          video.onloadedmetadata = () => resolve()
          video.onerror = () => reject(new Error('浏览器无法解码该视频格式（请尝试 MP4/H.264 或改用原生视频模式）'))
        })
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0
        const count = Math.max(4, Math.min(32, Number(frameCount) || 12))
        const vw = video.videoWidth || 1280
        const vh = video.videoHeight || 720
        const maxSide = 960
        const scale = Math.min(1, maxSide / Math.max(vw, vh))
        const cw = Math.max(160, Math.round(vw * scale))
        const ch = Math.max(90, Math.round(vh * scale))

        const canvas = document.createElement('canvas')
        canvas.width = cw
        canvas.height = ch
        const ctx2d = canvas.getContext('2d')
        const frames = []

        for (let i = 0; i < count; i += 1) {
          const ratio = count === 1 ? 0.5 : (i + 0.5) / count
          const targetTime = duration > 0 ? Math.min(Math.max(0, duration * ratio), Math.max(0, duration - 0.05)) : 0
          await new Promise((resolve) => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked)
              resolve()
            }
            video.addEventListener('seeked', onSeeked, { once: true })
            video.currentTime = targetTime
          })
          ctx2d.drawImage(video, 0, 0, cw, ch)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78)
          frames.push({ timestamp: formatDuration(targetTime), seconds: targetTime, dataUrl })
          if (typeof onProgress === 'function') onProgress(Math.round(((i + 1) / count) * 100))
        }
        return { durationSec: duration, frames }
      } finally {
        video.src = ''
        URL.revokeObjectURL(objectUrl)
      }
    }

    /** Chunked video upload via standard authenticated RPC channel. */
    async function uploadVideoChunked(rpc, projectId, file, signal, onProgress) {
      const init = await callRpc(rpc, 'uploadVideoInit', {
        projectId,
        fileName: file.name || 'video.mp4',
        mimeType: file.type || '',
        totalBytes: file.size || 0,
      }, signal)
      const uploadId = init.uploadId
      try {
        const total = file.size || 0
        let offset = 0
        while (offset < total) {
          if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
          const slice = file.slice(offset, offset + CHUNK_RAW_BYTES)
          const buf = new Uint8Array(await slice.arrayBuffer())
          await callRpc(rpc, 'uploadVideoChunk', {
            uploadId,
            chunkBase64: bytesToBase64(buf),
          }, signal)
          offset += buf.length
          if (typeof onProgress === 'function' && total > 0) {
            onProgress(Math.min(100, Math.round((offset / total) * 100)))
          }
        }
        return await callRpc(rpc, 'uploadVideoComplete', { uploadId }, signal)
      } catch (error) {
        await callRpc(rpc, 'uploadVideoCancel', { uploadId }).catch(() => {})
        throw error
      }
    }

    function readFileAsText(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('读取文件失败'))
        reader.readAsText(file)
      })
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('读取图片失败'))
        reader.readAsDataURL(file)
      })
    }

    // ---- Safe Pure-React Markdown Renderer (supports tables, lists, code, headings) ----

    function renderInlineMd(text, prefix) {
      const nodes = []
      const re = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g
      let last = 0
      let idx = 0
      let match
      while ((match = re.exec(text)) !== null) {
        if (match.index > last) nodes.push(text.slice(last, match.index))
        const key = `${prefix}-${idx++}`
        if (match[1] !== undefined) nodes.push(h('code', { key }, match[1]))
        else if (match[2] !== undefined) nodes.push(h('strong', { key }, match[2]))
        else if (match[3] !== undefined) nodes.push(h('em', { key }, match[3]))
        last = re.lastIndex
      }
      if (last < text.length) nodes.push(text.slice(last))
      return nodes.length > 0 ? nodes : text
    }

    function splitTableCells(line) {
      return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
    }

    function SimpleMarkdown({ text }) {
      const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
      const blocks = []
      let i = 0
      while (i < lines.length) {
        const line = lines[i]
        if (!line.trim()) { i += 1; continue }

        if (/^\s*```/.test(line)) {
          const codeLines = []
          i += 1
          while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
            codeLines.push(lines[i])
            i += 1
          }
          if (i < lines.length) i += 1
          blocks.push(h('pre', { key: `pre-${blocks.length}` }, h('code', null, codeLines.join('\n'))))
          continue
        }

        const heading = /^\s*(#{1,6})\s+(.+)$/.exec(line)
        if (heading) {
          const level = Math.min(6, heading[1].length)
          blocks.push(h(`h${level}`, { key: `h-${blocks.length}` }, renderInlineMd(heading[2].trim(), `h-${blocks.length}`)))
          i += 1
          continue
        }

        // Markdown table
        if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
          const headers = splitTableCells(line)
          i += 2
          const rows = []
          while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
            rows.push(splitTableCells(lines[i]))
            i += 1
          }
          blocks.push(h('div', { key: `tbl-${blocks.length}`, className: `${CN}__tableWrap` },
            h('table', { className: `${CN}__mdTable` },
              h('thead', null, h('tr', null, headers.map((cell, ci) => h('th', { key: ci }, renderInlineMd(cell, `th-${ci}`))))),
              h('tbody', null, rows.map((row, ri) =>
                h('tr', { key: ri }, headers.map((_, ci) => h('td', { key: ci }, renderInlineMd(row[ci] || '', `td-${ri}-${ci}`)))))),
            )))
          continue
        }

        if (/^\s*>\s?/.test(line)) {
          const q = []
          while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
            q.push(lines[i].replace(/^\s*>\s?/, ''))
            i += 1
          }
          blocks.push(h('blockquote', { key: `q-${blocks.length}` }, q.map((ql, qi) => h('p', { key: qi }, renderInlineMd(ql, `q-${qi}`)))))
          continue
        }

        if (/^\s*[-*+]\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*[-*+]\s+/, ''))
            i += 1
          }
          blocks.push(h('ul', { key: `ul-${blocks.length}` }, items.map((it, ii) => h('li', { key: ii }, renderInlineMd(it, `ul-${ii}`)))))
          continue
        }

        if (/^\s*\d+\.\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*\d+\.\s+/, ''))
            i += 1
          }
          blocks.push(h('ol', { key: `ol-${blocks.length}` }, items.map((it, ii) => h('li', { key: ii }, renderInlineMd(it, `ol-${ii}`)))))
          continue
        }

        if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) {
          blocks.push(h('hr', { key: `hr-${blocks.length}` }))
          i += 1
          continue
        }

        const para = []
        while (i < lines.length && lines[i].trim() && !/^\s*(```|#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?|---+\s*$)/.test(lines[i])) {
          if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) break
          para.push(lines[i])
          i += 1
        }
        blocks.push(h('p', { key: `p-${blocks.length}` }, renderInlineMd(para.join('\n'), `p-${blocks.length}`)))
      }
      return h('div', { className: `${CN}__markdown` }, blocks)
    }

    function MarkdownViewer({ t, text }) {
      const value = String(text || '')
      if (!value.trim()) return h('p', { className: `${CN}__muted` }, '—')
      if (DshMarkdownText) {
        return h('div', { className: `${CN}__markdownHost` },
          h(DshMarkdownText, {
            text: value,
            streaming: false,
            labels: {
              code: { copyLabel: t('copyCode'), copiedLabel: t('copied') },
              footnotes: t('footnotes'),
            },
          }))
      }
      return h(SimpleMarkdown, { text: value })
    }

    function modelOptionsFor(models, preferredRoles = []) {
      const list = Array.isArray(models) ? models : []
      const preferred = []
      const others = []
      for (const m of list) {
        const option = {
          value: m.id,
          label: `${m.name || m.modelName} (${m.modelName})`,
        }
        if (preferredRoles.length === 0 || preferredRoles.includes(m.role)) preferred.push(option)
        else others.push(option)
      }
      return [...preferred, ...others]
    }

    function categoryLabel(t, cat) {
      if (cat === 'character') return t('catCharacter')
      if (cat === 'turnaround') return t('catTurnaround')
      if (cat === 'prop') return t('catProp')
      if (cat === 'scene') return t('catScene')
      if (cat === 'storyboard') return t('catStoryboard')
      return t('catOther')
    }

    function RequireProjectEmpty({ t, onGoProjects }) {
      return h('div', { className: `${CN}__empty` },
        h('div', { className: `${CN}__emptyIcon` }, h(ClapperboardIcon, { size: 30 })),
        h('h2', null, t('needProjectTitle')),
        h('p', null, t('needProjectDesc')),
        h('button', {
          type: 'button',
          className: `${CN}__button ${CN}__buttonPrimary`,
          onClick: onGoProjects,
        }, t('goProjects')),
      )
    }

    // =========================================================================
    // TAB 1: MODEL CONFIGURATION
    // =========================================================================
    function ModelsTab({ t, form, snapshot, credentials, rpc }) {
      const models = Array.isArray(snapshot.value?.models) ? snapshot.value.models : []
      const canWrite = snapshot.status === 'ready' && snapshot.writable
      const [modal, setModal] = React.useState({ open: false, editId: '' })
      const [name, setName] = React.useState('')
      const [baseUrl, setBaseUrl] = React.useState('https://api.openai.com/v1')
      const [apiKey, setApiKey] = React.useState('')
      const [clearStoredKey, setClearStoredKey] = React.useState(false)
      const [modelName, setModelName] = React.useState('')
      const [apiFormat, setApiFormat] = React.useState('openai-chat')
      const [role, setRole] = React.useState('multimodal')
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState('')
      const [deletingId, setDeletingId] = React.useState('')
      const [testStates, setTestStates] = React.useState({})

      // Global path config
      const [projectsRootDir, setProjectsRootDir] = React.useState(snapshot.value?.projectsRootDir || '~/dsh-media-workspace')
      const [defaultBreakdownDir, setDefaultBreakdownDir] = React.useState(snapshot.value?.defaultBreakdownDir || '~/dsh-media-workspace/breakdowns')
      const [skillsExportDir, setSkillsExportDir] = React.useState(snapshot.value?.skillsExportDir || '~/.dsh/skills')
      const [pathNotice, setPathNotice] = React.useState('')

      React.useEffect(() => {
        if (snapshot.value?.projectsRootDir) setProjectsRootDir(snapshot.value.projectsRootDir)
        if (snapshot.value?.defaultBreakdownDir) setDefaultBreakdownDir(snapshot.value.defaultBreakdownDir)
        if (snapshot.value?.skillsExportDir) setSkillsExportDir(snapshot.value.skillsExportDir)
      }, [snapshot.value?.projectsRootDir, snapshot.value?.defaultBreakdownDir, snapshot.value?.skillsExportDir])

      const formId = React.useId()
      const editingModel = modal.editId ? models.find((m) => m.id === modal.editId) || null : null

      const openAdd = () => {
        setError('')
        setName('')
        setBaseUrl('https://api.openai.com/v1')
        setApiKey('')
        setClearStoredKey(false)
        setModelName('')
        setApiFormat('openai-chat')
        setRole('multimodal')
        setModal({ open: true, editId: '' })
      }

      const openEdit = (m) => {
        setError('')
        setName(m.name || '')
        setBaseUrl(m.baseUrl || '')
        setApiKey('')
        setClearStoredKey(false)
        setModelName(m.modelName || '')
        setApiFormat(m.apiFormat || 'openai-chat')
        setRole(m.role || 'multimodal')
        setModal({ open: true, editId: m.id })
      }

      const applyPreset = (preset) => {
        setBaseUrl(preset.baseUrl)
        setApiFormat(preset.apiFormat)
        setRole(preset.role)
        if (!modelName.trim()) setModelName(preset.modelName)
        if (!name.trim()) setName(`${preset.label} · ${preset.modelName}`)
      }

      const submitModel = (event) => {
        event.preventDefault()
        if (busy || !canWrite) return
        const cleanUrl = baseUrl.trim()
        const cleanModelName = modelName.trim()
        const cleanDisplayName = name.trim() || cleanModelName
        const cleanKey = apiKey.trim()
        if (!cleanUrl || !cleanModelName) {
          setError(t('modelRequiredErr'))
          return
        }
        setBusy(true)
        setError('')
        const isEditing = Boolean(editingModel)
        const id = isEditing ? editingModel.id : createClientId()
        const ref = modelApiKeyRef(id)

        void (async () => {
          let keyWritten = false
          try {
            let hasApiKey = isEditing ? Boolean(editingModel.hasApiKey) : false
            if (cleanKey) {
              const stored = await credentials.set(ref, cleanKey)
              if (!stored?.ok) throw new Error('API Key 写入凭据存储失败。')
              keyWritten = true
              hasApiKey = true
            } else if (isEditing && clearStoredKey) {
              await credentials.unset(ref).catch(() => {})
              hasApiKey = false
            }

            const latest = form.getSnapshot()
            const current = Array.isArray(latest.value?.models) ? latest.value.models : []
            const entry = {
              id,
              name: cleanDisplayName,
              baseUrl: cleanUrl,
              modelName: cleanModelName,
              apiFormat,
              role,
              hasApiKey,
            }
            const nextList = isEditing
              ? current.map((item) => (item.id === id ? entry : item))
              : [...current, entry]
            const accepted = await form.mutate([{ op: 'set', path: ['models'], value: nextList }], latest.revision)
            if (!accepted) throw new Error('模型配置保存被拒绝，请重试。')
            setModal({ open: false, editId: '' })
          } catch (err) {
            if (!isEditing && keyWritten) {
              await credentials.unset(ref).catch(() => {})
            }
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy(false)
          }
        })()
      }

      const confirmDeleteModel = (m) => {
        if (busy || !canWrite) return
        setBusy(true)
        void (async () => {
          try {
            const latest = form.getSnapshot()
            const current = Array.isArray(latest.value?.models) ? latest.value.models : []
            const nextList = current.filter((item) => item.id !== m.id)
            const accepted = await form.mutate([{ op: 'set', path: ['models'], value: nextList }], latest.revision)
            if (accepted) {
              await credentials.unset(modelApiKeyRef(m.id)).catch(() => {})
              setDeletingId('')
            }
          } finally {
            setBusy(false)
          }
        })()
      }

      const duplicateModel = (m) => {
        if (busy || !canWrite || !m) return
        setBusy(true)
        setError('')
        const newId = createClientId()
        void (async () => {
          try {
            // API keys are write-only on the wire, so the Host copies the secret
            // between credential refs; the browser never sees the value.
            let keyCopied = false
            if (m.hasApiKey === true && rpc) {
              const res = await callRpc(rpc, 'copyModelApiKey', {
                sourceModelId: m.id,
                targetModelId: newId,
              }).catch(() => null)
              keyCopied = res?.copied === true
            }
            const latest = form.getSnapshot()
            const current = Array.isArray(latest.value?.models) ? latest.value.models : []
            const baseName = String(m.name || m.modelName || '').trim() || 'model'
            let copyName = `${baseName} 副本`
            let suffix = 2
            while (current.some((item) => item.name === copyName)) {
              copyName = `${baseName} 副本 ${suffix++}`
            }
            const entry = { ...m, id: newId, name: copyName, hasApiKey: keyCopied }
            const accepted = await form.mutate([{ op: 'set', path: ['models'], value: [...current, entry] }], latest.revision)
            if (!accepted) throw new Error('模型配置保存被拒绝，请重试。')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy(false)
          }
        })()
      }

      const runTestModel = (m) => {
        setTestStates((prev) => ({ ...prev, [m.id]: { status: 'loading', message: t('modelTesting') } }))
        void callRpc(rpc, 'testModel', { modelId: m.id })
          .then((res) => {
            setTestStates((prev) => ({ ...prev, [m.id]: { status: 'ok', message: res.message || 'OK' } }))
          })
          .catch((err) => {
            setTestStates((prev) => ({ ...prev, [m.id]: { status: 'error', message: formatErrorMessage(t, err) } }))
          })
      }

      const saveGlobalPaths = (event) => {
        event.preventDefault()
        if (busy || !canWrite) return
        setBusy(true)
        setPathNotice('')
        void (async () => {
          try {
            const latest = form.getSnapshot()
            const accepted = await form.mutate([
              { op: 'set', path: ['projectsRootDir'], value: projectsRootDir.trim() || '~/dsh-media-workspace' },
              { op: 'set', path: ['defaultBreakdownDir'], value: defaultBreakdownDir.trim() || '~/dsh-media-workspace/breakdowns' },
              { op: 'set', path: ['skillsExportDir'], value: skillsExportDir.trim() || '~/.dsh/skills' },
            ], latest.revision)
            setPathNotice(accepted ? t('saved') : '保存失败')
          } finally {
            setBusy(false)
          }
        })()
      }

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('modelsTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('modelsDesc')),
          ),
          h('button', {
            type: 'button',
            className: `${CN}__button ${CN}__buttonPrimary`,
            disabled: !canWrite || busy,
            onClick: openAdd,
          }, `+ ${t('addModel')}`),
        ),
        models.length === 0
          ? h('div', { className: `${CN}__emptyCompact` }, h('p', null, t('modelEmpty')))
          : h('div', { className: `${CN}__cardGrid` }, models.map((m) => {
              const ts = testStates[m.id]
              const isConfirming = deletingId === m.id
              return h('div', { key: m.id, className: `${CN}__card` },
                h('div', { className: `${CN}__cardTop` },
                  h('div', { className: `${CN}__cardTitleRow` },
                    h('strong', { className: `${CN}__cardTitle` }, m.name || m.modelName),
                    h('span', { className: `${CN}__badge ${CN}__badgeActive` }, m.role || 'multimodal'),
                    h('span', { className: `${CN}__badge` }, m.apiFormat || 'openai-chat'),
                    h('span', { className: `${CN}__badge ${m.hasApiKey ? `${CN}__badgeDone` : ''}` },
                      m.hasApiKey ? t('modelApiKeySet') : t('modelApiKeyUnset')),
                  ),
                ),
                h('div', { className: `${CN}__kvList` },
                  h('div', { className: `${CN}__kv` }, h('span', null, 'Model'), h('code', null, m.modelName)),
                  h('div', { className: `${CN}__kv` }, h('span', null, 'URL'), h('code', null, m.baseUrl)),
                ),
                ts && h('p', {
                  className: ts.status === 'error' ? `${CN}__error` : ts.status === 'ok' ? `${CN}__success` : `${CN}__status`,
                }, ts.message),
                isConfirming
                  ? h('div', { className: `${CN}__inlineConfirm` },
                      h('span', null, `${t('confirmDelete')}「${m.name || m.modelName}」？`),
                      h('div', { className: `${CN}__rowActions` },
                        h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => setDeletingId('') }, t('cancel')),
                        h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDanger`, disabled: busy, onClick: () => confirmDeleteModel(m) }, t('confirmDelete')),
                      ))
                  : h('div', { className: `${CN}__cardActions` },
                      h('button', {
                        type: 'button', className: `${CN}__button ${CN}__buttonSm`,
                        disabled: ts?.status === 'loading',
                        onClick: () => runTestModel(m),
                      }, ts?.status === 'loading' ? t('modelTesting') : t('modelTest')),
                      h('button', {
                        type: 'button', className: `${CN}__button ${CN}__buttonSm`,
                        disabled: !canWrite || busy,
                        onClick: () => openEdit(m),
                      }, t('edit')),
                      h('button', {
                        type: 'button', className: `${CN}__button ${CN}__buttonSm`,
                        disabled: !canWrite || busy,
                        onClick: () => duplicateModel(m),
                      }, t('duplicateModel')),
                      h('button', {
                        type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`,
                        disabled: !canWrite || busy,
                        onClick: () => setDeletingId(m.id),
                      }, t('delete')),
                    ),
              )
            })),
        h('form', { className: `${CN}__panel`, onSubmit: saveGlobalPaths },
          h('h3', { className: `${CN}__panelTitle` }, t('globalPathsTitle')),
          h('p', { className: `${CN}__hint` }, t('globalPathsDesc')),
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('projectsRootDir')),
              h('input', {
                type: 'text', value: projectsRootDir, disabled: !canWrite || busy,
                onChange: (e) => setProjectsRootDir(e.target.value),
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('defaultBreakdownDir')),
              h('input', {
                type: 'text', value: defaultBreakdownDir, disabled: !canWrite || busy,
                onChange: (e) => setDefaultBreakdownDir(e.target.value),
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('skillsExportDir')),
              h('input', {
                type: 'text', value: skillsExportDir, disabled: !canWrite || busy,
                onChange: (e) => setSkillsExportDir(e.target.value),
              }),
            ),
          ),
          h('div', { className: `${CN}__rowBetween` },
            pathNotice ? h('span', { className: `${CN}__success` }, pathNotice) : h('span'),
            h('button', { type: 'submit', className: `${CN}__button`, disabled: !canWrite || busy }, t('savePaths')),
          ),
        ),
        h(DialogModal, {
          open: modal.open,
          title: editingModel ? t('editModel') : t('addModel'),
          closeLabel: t('close'),
          onClose: () => { if (!busy) setModal({ open: false, editId: '' }) },
          footer: [
            h('button', { key: 'cancel', type: 'button', className: `${CN}__button`, disabled: busy, onClick: () => setModal({ open: false, editId: '' }) }, t('cancel')),
            h('button', { key: 'save', type: 'submit', form: formId, className: `${CN}__button ${CN}__buttonPrimary`, disabled: busy }, busy ? t('saving') : t('save')),
          ],
        },
        h('form', { id: formId, className: `${CN}__fields`, onSubmit: submitModel },
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          !editingModel && h('div', { className: `${CN}__field` },
            h('label', null, t('modelPresets')),
            h('div', { className: `${CN}__chips` }, MODEL_PRESETS.map((p) =>
              h('button', {
                key: p.label, type: 'button', className: `${CN}__chip`,
                onClick: () => applyPreset(p),
              }, p.label))),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('modelDisplayName')),
            h('input', {
              type: 'text', value: name, placeholder: t('modelDisplayNamePlaceholder'),
              onChange: (e) => setName(e.target.value),
            }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, `${t('modelBaseUrl')} *`),
            h('input', {
              type: 'text', value: baseUrl, required: true, placeholder: t('modelBaseUrlPlaceholder'),
              onChange: (e) => setBaseUrl(e.target.value),
            }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, `${t('modelNameLabel')} *`),
            h('input', {
              type: 'text', value: modelName, required: true, placeholder: t('modelNamePlaceholder'),
              onChange: (e) => setModelName(e.target.value),
            }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('modelApiKey')),
            h('input', {
              type: 'password', value: apiKey, autoComplete: 'off', spellCheck: false,
              placeholder: editingModel ? t('modelApiKeyEditPlaceholder') : t('modelApiKeyPlaceholder'),
              onChange: (e) => setApiKey(e.target.value),
            }),
            editingModel && editingModel.hasApiKey && h('label', { className: `${CN}__checkboxRow` },
              h('input', { type: 'checkbox', checked: clearStoredKey, onChange: (e) => setClearStoredKey(e.target.checked) }),
              h('span', null, t('modelClearKey')),
            ),
          ),
          h('div', { className: `${CN}__formGrid2` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('modelFormat')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: apiFormat,
                options: API_FORMAT_OPTIONS,
                ariaLabel: t('modelFormat'),
                onChange: setApiFormat,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('modelRole')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: role,
                options: ROLE_OPTIONS,
                ariaLabel: t('modelRole'),
                onChange: setRole,
              }),
            ),
          ),
        )),
      )
    }

    // =========================================================================
    // TAB 2: PROJECTS & PIPELINE OVERVIEW
    // =========================================================================
    function ProjectsTab({ t, rpc, models, projects, activeProject, defaultBreakdownDir, onReloadProjects, onSelectProject, onJumpTab }) {
      const [modal, setModal] = React.useState({ open: false, editProject: null })
      const [name, setName] = React.useState('')
      const [genre, setGenre] = React.useState('短剧 / 视频创作')
      const [aspectRatio, setAspectRatio] = React.useState('16:9')
      const [description, setDescription] = React.useState('')
      const [visualStyleNotes, setVisualStyleNotes] = React.useState('')
      const [breakdownOutputDir, setBreakdownOutputDir] = React.useState('')
      const [defBreakdown, setDefBreakdown] = React.useState('')
      const [defText, setDefText] = React.useState('')
      const [defImage, setDefImage] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState('')
      const [deletingId, setDeletingId] = React.useState('')
      const [deleteFiles, setDeleteFiles] = React.useState(false)
      const formId = React.useId()

      const openCreate = () => {
        setError('')
        setName('')
        setGenre('短剧 / 视频创作')
        setAspectRatio('16:9')
        setDescription('')
        setVisualStyleNotes('')
        setBreakdownOutputDir('')
        setDefBreakdown(models.find((m) => m.role === 'multimodal')?.id || models[0]?.id || '')
        setDefText(models.find((m) => m.role === 'text' || m.role === 'multimodal')?.id || models[0]?.id || '')
        setDefImage(models.find((m) => m.role === 'image')?.id || '')
        setModal({ open: true, editProject: null })
      }

      const openEdit = (p) => {
        setError('')
        setName(p.name || '')
        setGenre(p.genre || '')
        setAspectRatio(p.aspectRatio || '16:9')
        setDescription(p.description || '')
        setVisualStyleNotes(p.visualStyleNotes || '')
        setBreakdownOutputDir(p.breakdownOutputDir || p.resolvedBreakdownDir || '')
        setDefBreakdown(p.defaultModels?.breakdown || '')
        setDefText(p.defaultModels?.text || '')
        setDefImage(p.defaultModels?.image || '')
        setModal({ open: true, editProject: p })
      }

      const submitProject = (event) => {
        event.preventDefault()
        if (busy) return
        if (!name.trim()) { setError('项目名称不能为空。'); return }
        setBusy(true)
        setError('')
        const editing = modal.editProject
        const payload = {
          ...(editing ? { projectId: editing.id } : {}),
          name: name.trim(),
          genre: genre.trim(),
          aspectRatio,
          description: description.trim(),
          visualStyleNotes: visualStyleNotes.trim(),
          breakdownOutputDir: breakdownOutputDir.trim(),
          defaultModels: { breakdown: defBreakdown, text: defText, image: defImage },
        }
        void callRpc(rpc, editing ? 'updateProject' : 'createProject', payload)
          .then((saved) => {
            setModal({ open: false, editProject: null })
            onReloadProjects(saved.id)
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setBusy(false))
      }

      const confirmDelete = (p) => {
        if (busy) return
        setBusy(true)
        void callRpc(rpc, 'deleteProject', { projectId: p.id, deleteFiles })
          .then(() => {
            setDeletingId('')
            setDeleteFiles(false)
            onReloadProjects('')
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setBusy(false))
      }

      const modelSelectOptions = [{ value: '', label: '— 未指定 —' }, ...modelOptionsFor(models)]

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('projectsTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('projectsDesc')),
          ),
          h('button', {
            type: 'button',
            className: `${CN}__button ${CN}__buttonPrimary`,
            onClick: openCreate,
          }, `+ ${t('createProjectQuick')}`),
        ),
        error && !modal.open && h('p', { className: `${CN}__error`, role: 'alert' }, error),
        activeProject && h('div', { className: `${CN}__panel` },
          h('div', { className: `${CN}__rowBetween` },
            h('div', null,
              h('h3', { className: `${CN}__panelTitle` }, `${t('pipelineOverview')}：${activeProject.name}`),
              h('p', { className: `${CN}__hint` }, `${activeProject.genre || '—'} · ${activeProject.aspectRatio || '16:9'} · 拉片目录：${activeProject.resolvedBreakdownDir || activeProject.breakdownOutputDir || defaultBreakdownDir}`),
            ),
            h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => openEdit(activeProject) }, t('edit')),
          ),
          h('div', { className: `${CN}__pipelineGrid` }, [
            { tab: 'breakdown', step: 'Step 3', label: t('tabBreakdown'), count: activeProject.counts?.breakdowns ?? 0, unit: '篇 MD' },
            { tab: 'style', step: 'Step 4', label: t('tabStyle'), count: activeProject.counts?.skills ?? 0, unit: '个 Skill' },
            { tab: 'script', step: 'Step 5', label: t('tabScript'), count: activeProject.counts?.scripts ?? 0, unit: '篇剧本' },
            { tab: 'storyboard', step: 'Step 6', label: t('tabStoryboard'), count: activeProject.counts?.storyboards ?? 0, unit: '份分镜' },
            { tab: 'assets', step: 'Step 7', label: t('tabAssets'), count: `${activeProject.counts?.generatedAssets ?? 0}/${activeProject.counts?.assets ?? 0}`, unit: '已出图' },
          ].map((stage) =>
            h('button', {
              key: stage.tab,
              type: 'button',
              className: `${CN}__pipelineCard`,
              onClick: () => onJumpTab(stage.tab),
            },
            h('span', { className: `${CN}__pipelineStep` }, stage.step),
            h('strong', { className: `${CN}__pipelineLabel` }, stage.label),
            h('span', { className: `${CN}__pipelineCount` }, `${stage.count} ${stage.unit}`)))),
        ),
        projects.length === 0
          ? h('div', { className: `${CN}__empty` },
              h('div', { className: `${CN}__emptyIcon` }, h(ClapperboardIcon, { size: 30 })),
              h('h2', null, t('noProjectYet')),
              h('p', null, t('needProjectDesc')),
              h('button', { type: 'button', className: `${CN}__button ${CN}__buttonPrimary`, onClick: openCreate }, `+ ${t('createProjectQuick')}`),
            )
          : h('div', { className: `${CN}__cardGrid` }, projects.map((p) => {
              const isActive = activeProject?.id === p.id
              const isConfirming = deletingId === p.id
              return h('div', { key: p.id, className: `${CN}__card ${isActive ? 'is-selected' : ''}` },
                h('div', { className: `${CN}__cardTop` },
                  h('div', { className: `${CN}__cardTitleRow` },
                    h('strong', { className: `${CN}__cardTitle` }, p.name),
                    isActive && h('span', { className: `${CN}__badge ${CN}__badgeActive` }, '当前项目'),
                    h('span', { className: `${CN}__badge` }, p.aspectRatio || '16:9'),
                  ),
                ),
                p.description && h('p', { className: `${CN}__cardDesc` }, p.description),
                h('div', { className: `${CN}__kvList` },
                  h('div', { className: `${CN}__kv` }, h('span', null, '项目目录'), h('code', null, p.resolvedProjectDir || p.projectDir)),
                  h('div', { className: `${CN}__kv` }, h('span', null, '拉片目录'), h('code', null, p.resolvedBreakdownDir || p.breakdownOutputDir)),
                ),
                isConfirming
                  ? h('div', { className: `${CN}__inlineConfirm` },
                      h('label', { className: `${CN}__checkboxRow` },
                        h('input', { type: 'checkbox', checked: deleteFiles, onChange: (e) => setDeleteFiles(e.target.checked) }),
                        h('span', null, t('projectDeleteFiles')),
                      ),
                      h('div', { className: `${CN}__rowActions` },
                        h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => setDeletingId('') }, t('cancel')),
                        h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDanger`, disabled: busy, onClick: () => confirmDelete(p) }, t('confirmDelete')),
                      ))
                  : h('div', { className: `${CN}__cardActions` },
                      !isActive && h('button', {
                        type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`,
                        onClick: () => onSelectProject(p.id),
                      }, '切换为此项目'),
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => openEdit(p) }, t('edit')),
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`, onClick: () => { setDeleteFiles(false); setDeletingId(p.id) } }, t('delete')),
                    ),
              )
            })),
        h(DialogModal, {
          open: modal.open,
          title: modal.editProject ? t('projectFormEdit') : t('projectFormNew'),
          closeLabel: t('close'),
          onClose: () => { if (!busy) setModal({ open: false, editProject: null }) },
          footer: [
            h('button', { key: 'c', type: 'button', className: `${CN}__button`, disabled: busy, onClick: () => setModal({ open: false, editProject: null }) }, t('cancel')),
            h('button', { key: 's', type: 'submit', form: formId, className: `${CN}__button ${CN}__buttonPrimary`, disabled: busy }, busy ? t('saving') : t('save')),
          ],
        },
        h('form', { id: formId, className: `${CN}__fields`, onSubmit: submitProject },
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          h('div', { className: `${CN}__field` },
            h('label', null, `${t('projectName')} *`),
            h('input', { type: 'text', value: name, required: true, placeholder: t('projectNamePlaceholder'), onChange: (e) => setName(e.target.value) }),
          ),
          h('div', { className: `${CN}__formGrid2` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('projectGenre')),
              h('input', { type: 'text', value: genre, placeholder: t('projectGenrePlaceholder'), onChange: (e) => setGenre(e.target.value) }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('projectAspect')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: aspectRatio, options: ASPECT_OPTIONS, ariaLabel: t('projectAspect'), onChange: setAspectRatio }),
            ),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('projectBreakdownDir')),
            h('input', { type: 'text', value: breakdownOutputDir, placeholder: defaultBreakdownDir || t('projectBreakdownDirPlaceholder'), onChange: (e) => setBreakdownOutputDir(e.target.value) }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('projectDesc')),
            h('textarea', { rows: 2, value: description, placeholder: t('projectDescPlaceholder'), onChange: (e) => setDescription(e.target.value) }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('projectVisualNotes')),
            h('textarea', { rows: 2, value: visualStyleNotes, placeholder: t('projectVisualNotesPlaceholder'), onChange: (e) => setVisualStyleNotes(e.target.value) }),
          ),
          models.length > 0 && h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('projectDefaultBreakdownModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: defBreakdown, options: modelSelectOptions, ariaLabel: t('projectDefaultBreakdownModel'), onChange: setDefBreakdown }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('projectDefaultTextModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: defText, options: modelSelectOptions, ariaLabel: t('projectDefaultTextModel'), onChange: setDefText }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('projectDefaultImageModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: defImage, options: modelSelectOptions, ariaLabel: t('projectDefaultImageModel'), onChange: setDefImage }),
            ),
          ),
        )),
      )
    }

    // =========================================================================
    // TAB 3: VIDEO BREAKDOWN (拉片)
    // =========================================================================
    function BreakdownTab({
      t,
      rpc,
      models,
      activeProject,
      breakdownJobs = [],
      breakdownRevision = 0,
      nowTs = Date.now(),
      onJobStarted,
      onCancelJob,
      onDismissJob,
      onClearFinishedJobs,
      onGoProjects,
      onGoModels,
      onNextToStyle,
      onCountsChanged,
    }) {
      const [items, setItems] = React.useState([])
      const [selectedId, setSelectedId] = React.useState('')
      const [sourceMode, setSourceMode] = React.useState('upload') // 'upload' | 'local'
      const [videoFiles, setVideoFiles] = React.useState([])
      const [videoPreviewUrl, setVideoPreviewUrl] = React.useState('')
      const [localVideoPath, setLocalVideoPath] = React.useState('')
      const [modelId, setModelId] = React.useState('')
      const [preset, setPreset] = React.useState('film')
      const [videoInputMode, setVideoInputMode] = React.useState('auto')
      const [keyframeCount, setKeyframeCount] = React.useState('12')
      const [outputDir, setOutputDir] = React.useState('')
      const [fileName, setFileName] = React.useState('')
      const [customInstructions, setCustomInstructions] = React.useState('')
      const [submitting, setSubmitting] = React.useState(false)
      const [stageMsg, setStageMsg] = React.useState('')
      const [progress, setProgress] = React.useState(0)
      const [error, setError] = React.useState('')
      const [submitNotice, setSubmitNotice] = React.useState('')
      const [editMode, setEditMode] = React.useState(false)
      const [draftContent, setDraftContent] = React.useState('')
      const [saveNotice, setSaveNotice] = React.useState('')
      const [copiedPath, setCopiedPath] = React.useState('')
      const abortRef = React.useRef(null)

      const loadBreakdowns = React.useCallback(() => {
        if (!activeProject?.id) return
        void callRpc(rpc, 'listBreakdowns', { projectId: activeProject.id })
          .then((res) => {
            const list = res.items || []
            setItems(list)
            if (res.defaultOutputDir) setOutputDir((prev) => prev || res.defaultOutputDir)
            setSelectedId((prev) => (list.some((x) => x.id === prev) ? prev : (list[0]?.id || '')))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }, [rpc, activeProject?.id, t])

      React.useEffect(() => {
        if (!activeProject?.id) return
        setOutputDir(activeProject.resolvedBreakdownDir || activeProject.breakdownOutputDir || '')
        const preferred = activeProject.defaultModels?.breakdown
          || models.find((m) => m.role === 'multimodal')?.id
          || models[0]?.id
          || ''
        setModelId((prev) => (models.some((m) => m.id === prev) ? prev : preferred))
        loadBreakdowns()
      }, [activeProject?.id, activeProject?.resolvedBreakdownDir, activeProject?.breakdownOutputDir, activeProject?.defaultModels?.breakdown, models, loadBreakdowns])

      React.useEffect(() => {
        if (breakdownRevision > 0) loadBreakdowns()
      }, [breakdownRevision, loadBreakdowns])

      React.useEffect(() => {
        if (videoFiles.length !== 1 || typeof URL === 'undefined' || !URL.createObjectURL) {
          setVideoPreviewUrl('')
          return undefined
        }
        const url = URL.createObjectURL(videoFiles[0])
        setVideoPreviewUrl(url)
        return () => URL.revokeObjectURL(url)
      }, [videoFiles])

      React.useEffect(() => () => {
        // Only aborts in-flight browser upload/keyframe extraction; Host background jobs keep running.
        abortRef.current?.abort()
      }, [])

      if (!activeProject) return h(RequireProjectEmpty, { t, onGoProjects })

      const activeItem = items.find((x) => x.id === selectedId) || items[0] || null
      const selectedModel = models.find((m) => m.id === modelId) || null
      const modelOptions = modelOptionsFor(models, ['multimodal', 'text'])
      const projectJobs = Array.isArray(breakdownJobs)
        ? breakdownJobs.filter((j) => j.projectId === activeProject.id && (!j.type || j.type === 'breakdown'))
        : []
      const isBatchUpload = sourceMode === 'upload' && videoFiles.length > 1

      const onPickVideo = (event) => {
        const picked = Array.from(event.target.files || [])
        event.target.value = ''
        if (picked.length === 0) return
        setVideoFiles((prev) => {
          const seen = new Set(prev.map((f) => `${f.name}|${f.size}|${f.lastModified}`))
          const next = [...prev]
          for (const f of picked) {
            const key = `${f.name}|${f.size}|${f.lastModified}`
            if (!seen.has(key)) {
              seen.add(key)
              next.push(f)
            }
          }
          return next
        })
        setError('')
        setSubmitNotice('')
      }

      const removeVideoFile = (index) => {
        setVideoFiles((prev) => prev.filter((_, i) => i !== index))
        setError('')
        setSubmitNotice('')
      }

      const onImportMd = (event) => {
        const file = event.target.files?.[0]
        if (!file) return
        void readFileAsText(file)
          .then((content) => callRpc(rpc, 'saveBreakdown', {
            projectId: activeProject.id,
            title: file.name.replace(/\.(md|markdown|txt)$/i, ''),
            fileName: file.name.endsWith('.md') ? file.name : `${file.name}.md`,
            outputDir,
            content,
          }))
          .then((saved) => {
            setItems((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)])
            setSelectedId(saved.id)
            onCountsChanged()
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const startBreakdown = () => {
        if (submitting) return
        if (!selectedModel) { setError(t('noModelsHint')); return }
        const isBatch = isBatchUpload
        if (sourceMode === 'upload' && videoFiles.length === 0) { setError('请先选择要上传的视频文件。'); return }
        if (sourceMode === 'local' && !localVideoPath.trim()) { setError('请先填写本机视频路径。'); return }

        const controller = new AbortController()
        abortRef.current = controller
        setSubmitting(true)
        setError('')
        setSubmitNotice('')
        setProgress(0)

        void (async () => {
          const isGemini = selectedModel.apiFormat === 'gemini' || selectedModel.apiFormat === 'gemini-image'
          const needsBrowserFrames = sourceMode === 'upload'
            && (videoInputMode === 'keyframes' || (videoInputMode === 'auto' && !isGemini))
          const needsRawUpload = sourceMode === 'upload'
            && (videoInputMode === 'native-video' || (videoInputMode === 'auto' && isGemini))
          const jobs = sourceMode === 'upload' ? videoFiles : [null]
          const failures = []
          let startedCount = 0

          try {
            for (let i = 0; i < jobs.length; i += 1) {
              if (controller.signal.aborted) break
              const file = jobs[i]
              const tag = jobs.length > 1 ? `[${i + 1}/${jobs.length}] ` : ''
              const jobLabel = file ? file.name : localVideoPath.trim()
              try {
                let uploadId = ''
                let frames = []
                let durationSec = 0
                const videoName = file ? file.name : ''

                if (file) {
                  if (needsBrowserFrames) {
                    setStageMsg(`${tag}${t('extractingFrames')}`)
                    const extracted = await extractBrowserKeyframes(file, Number(keyframeCount) || 12, (p) => setProgress(p))
                    frames = extracted.frames
                    durationSec = extracted.durationSec
                  }
                  if (needsRawUpload || frames.length === 0) {
                    setStageMsg(`${tag}${t('uploadingVideo')}`)
                    setProgress(0)
                    const uploaded = await uploadVideoChunked(rpc, activeProject.id, file, controller.signal, (p) => setProgress(p))
                    uploadId = uploaded.uploadId
                  }
                }

                setStageMsg(`${tag}${t('submittingBreakdown')}`)
                setProgress(100)
                const job = await callRpc(rpc, 'startBreakdownJob', {
                  projectId: activeProject.id,
                  modelId: selectedModel.id,
                  uploadId,
                  localVideoPath: sourceMode === 'local' ? localVideoPath.trim() : '',
                  videoName,
                  durationSec,
                  preset,
                  videoInputMode,
                  frames,
                  outputDir: outputDir.trim(),
                  fileName: isBatch ? '' : fileName.trim(),
                  customInstructions: customInstructions.trim(),
                }, controller.signal)

                startedCount += 1
                if (typeof onJobStarted === 'function') onJobStarted(job)
              } catch (err) {
                if (controller.signal.aborted) break
                failures.push(`${jobLabel}（${formatErrorMessage(t, err)}）`)
              }
            }

            if (startedCount > 0) {
              if (!isBatch) setFileName('')
              setSubmitNotice(jobs.length > 1
                ? `${t('breakdownSubmittedNotice')}（${startedCount}/${jobs.length}）`
                : t('breakdownSubmittedNotice'))
            }
            if (failures.length > 0) {
              setError(`${t('breakdownBatchPartial')}：${failures.join('；')}`)
            }
          } catch (err) {
            if (!controller.signal.aborted) setError(formatErrorMessage(t, err))
          } finally {
            setSubmitting(false)
            setStageMsg('')
            abortRef.current = null
          }
        })()
      }

      const viewJobResult = (job) => {
        const resultId = job?.result?.id
        if (!resultId) return
        if (items.some((x) => x.id === resultId)) {
          setSelectedId(resultId)
          setEditMode(false)
          setSaveNotice('')
          return
        }
        void callRpc(rpc, 'listBreakdowns', { projectId: activeProject.id })
          .then((res) => {
            const list = res.items || []
            setItems(list)
            setSelectedId(resultId)
            setEditMode(false)
            setSaveNotice('')
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const saveEditedMd = () => {
        if (!activeItem) return
        setSaveNotice('')
        void callRpc(rpc, 'saveBreakdown', {
          projectId: activeProject.id,
          id: activeItem.id,
          title: activeItem.title,
          content: draftContent,
        })
          .then((updated) => {
            setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
            setEditMode(false)
            setSaveNotice(t('saved'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const deleteItem = (item) => {
        void callRpc(rpc, 'deleteBreakdown', { projectId: activeProject.id, breakdownId: item.id, deleteFile: false })
          .then(() => {
            setItems((prev) => {
              const next = prev.filter((x) => x.id !== item.id)
              if (selectedId === item.id) setSelectedId(next[0]?.id || '')
              return next
            })
            onCountsChanged()
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('breakdownTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('breakdownDesc')),
          ),
          h('div', { className: `${CN}__rowActions` },
            h('label', { className: `${CN}__button ${CN}__fileBtn` },
              t('importMarkdown'),
              h('input', { type: 'file', accept: '.md,.markdown,.txt', onChange: onImportMd }),
            ),
            items.length > 0 && h('button', {
              type: 'button',
              className: `${CN}__button ${CN}__buttonPrimary`,
              onClick: onNextToStyle,
            }, t('nextToStyle')),
          ),
        ),
        models.length === 0 && h('div', { className: `${CN}__warningRow` },
          h('span', null, t('noModelsHint')),
          h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: onGoModels }, t('goModels')),
        ),
        h('div', { className: `${CN}__panel` },
          h('div', { className: `${CN}__segmented` },
            h('button', { type: 'button', className: `${CN}__segBtn ${sourceMode === 'upload' ? 'is-active' : ''}`, onClick: () => setSourceMode('upload') }, t('videoSourceUpload')),
            h('button', { type: 'button', className: `${CN}__segBtn ${sourceMode === 'local' ? 'is-active' : ''}`, onClick: () => setSourceMode('local') }, t('videoSourceLocal')),
          ),
          sourceMode === 'upload'
            ? h('div', { className: `${CN}__uploadRow` },
                h('label', { className: `${CN}__uploadBox` },
                  h('input', { type: 'file', accept: 'video/*', multiple: true, onChange: onPickVideo, disabled: submitting }),
                  h('strong', null, videoFiles.length === 0
                    ? t('pickVideoFile')
                    : videoFiles.length === 1
                      ? `${videoFiles[0].name} (${(videoFiles[0].size / 1024 / 1024).toFixed(2)} MB)`
                      : `${videoFiles.length} 个视频文件`),
                  h('span', { className: `${CN}__hint` }, '支持多选视频 · 分片上传 · 浏览器零依赖自动抽帧，提交后自动转入后台拉片'),
                ),
                videoPreviewUrl && h('video', { className: `${CN}__videoPreview`, src: videoPreviewUrl, controls: true }),
              )
            : h('div', { className: `${CN}__field` },
                h('label', null, t('videoSourceLocal')),
                h('input', { type: 'text', value: localVideoPath, disabled: submitting, placeholder: t('localVideoPathPlaceholder'), onChange: (e) => setLocalVideoPath(e.target.value) }),
              ),
          isBatchUpload && h('div', { className: `${CN}__chips` },
            videoFiles.map((f, i) => h('span', {
              key: `${f.name}-${f.size}-${f.lastModified}`,
              className: `${CN}__chipRemovable`,
            },
              h('span', null, `${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`),
              h('button', { type: 'button', disabled: submitting, onClick: () => removeVideoFile(i) }, '×')))),
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('selectModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: modelId, options: modelOptions, disabled: submitting, ariaLabel: t('selectModel'), onChange: setModelId }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('breakdownPreset')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: preset, options: BREAKDOWN_PRESET_OPTIONS, disabled: submitting, ariaLabel: t('breakdownPreset'), onChange: setPreset }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('videoInputMode')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: videoInputMode,
                disabled: submitting,
                ariaLabel: t('videoInputMode'),
                options: [
                  { value: 'auto', label: t('modeAuto') },
                  { value: 'native-video', label: t('modeNativeVideo') },
                  { value: 'keyframes', label: t('modeKeyframes') },
                ],
                onChange: setVideoInputMode,
              }),
            ),
          ),
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('breakdownOutputDir')),
              h('input', { type: 'text', value: outputDir, disabled: submitting, onChange: (e) => setOutputDir(e.target.value) }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('breakdownFileName')),
              h('input', { type: 'text', value: fileName, disabled: submitting || isBatchUpload, placeholder: t('breakdownFileNamePlaceholder'), onChange: (e) => setFileName(e.target.value) }),
              isBatchUpload && h('span', { className: `${CN}__hint` }, '多选模式下每个视频按其文件名自动命名'),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('keyframeCount')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: keyframeCount,
                disabled: submitting,
                ariaLabel: t('keyframeCount'),
                options: ['8', '12', '16', '24'].map((n) => ({ value: n, label: `${n} 帧` })),
                onChange: setKeyframeCount,
              }),
            ),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('breakdownCustomPrompt')),
            h('textarea', { rows: 2, value: customInstructions, disabled: submitting, placeholder: t('breakdownCustomPromptPlaceholder'), onChange: (e) => setCustomInstructions(e.target.value) }),
          ),
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          submitNotice && h('p', { className: `${CN}__success`, role: 'status' }, submitNotice),
          submitting && h('div', { className: `${CN}__progressWrap` },
            h('span', { className: `${CN}__status` }, `${stageMsg} ${progress > 0 && progress < 100 ? `(${progress}%)` : ''}`),
            h('div', { className: `${CN}__progressBar` }, h('div', { className: `${CN}__progressFill`, style: { width: `${progress}%` } })),
          ),
          h('div', { className: `${CN}__rowActions` },
            h('button', {
              type: 'button',
              className: `${CN}__button ${CN}__buttonPrimary`,
              disabled: submitting || models.length === 0,
              onClick: startBreakdown,
            }, submitting ? (stageMsg || t('submittingBreakdown')) : t('startBreakdown')),
            submitting && h('button', {
              type: 'button',
              className: `${CN}__button ${CN}__buttonDangerGhost`,
              onClick: () => abortRef.current?.abort(),
            }, t('cancel')),
          ),
        ),
        h(BackgroundJobsPanel, {
          t,
          title: t('breakdownJobsTitle'),
          jobs: projectJobs,
          nowTs,
          onCancelJob,
          onDismissJob,
          onClearFinished: typeof onClearFinishedJobs === 'function' ? () => onClearFinishedJobs(activeProject.id, 'breakdown') : undefined,
          onViewResult: viewJobResult,
        }),
        items.length === 0
          ? h('div', { className: `${CN}__emptyCompact` }, h('p', null, t('breakdownEmpty')))
          : h('div', { className: `${CN}__split` },
              h('div', { className: `${CN}__listPane` },
                h('div', { className: `${CN}__listHeader` }, h('span', null, `${t('breakdownListTitle')} (${items.length})`)),
                h('div', { className: `${CN}__listScroll` }, items.map((item) =>
                  h('div', {
                    key: item.id,
                    role: 'button',
                    tabIndex: 0,
                    className: `${CN}__listItem ${activeItem?.id === item.id ? 'is-selected' : ''}`,
                    onClick: () => { setSelectedId(item.id); setEditMode(false); setSaveNotice('') },
                  },
                  h('div', { className: `${CN}__listItemTitle` }, item.title),
                  h('div', { className: `${CN}__listItemMeta` },
                    h('span', null, item.modelName || '导入文档'),
                    h('span', null, formatDate(item.updatedAt || item.createdAt)),
                  )))),
              ),
              h('div', { className: `${CN}__detailPane` },
                activeItem && h('div', { className: `${CN}__detailScroll` },
                  h('div', { className: `${CN}__detailHeader` },
                    h('div', null,
                      h('h3', { className: `${CN}__detailTitle` }, activeItem.title),
                      activeItem.filePath && h('div', { className: `${CN}__pathRow` },
                        h('span', { className: `${CN}__hint` }, `${t('savedLocalPath')}：`),
                        h('code', { className: `${CN}__pathCode` }, activeItem.filePath),
                        h('button', {
                          type: 'button',
                          className: `${CN}__button ${CN}__buttonSm`,
                          onClick: () => {
                            void copyText(activeItem.filePath).then(() => {
                              setCopiedPath(activeItem.filePath)
                              setTimeout(() => setCopiedPath(''), 1500)
                            }).catch(() => {})
                          },
                        }, copiedPath === activeItem.filePath ? t('copied') : t('copyPath')),
                      ),
                    ),
                    h('div', { className: `${CN}__rowActions` },
                      saveNotice && h('span', { className: `${CN}__success` }, saveNotice),
                      !editMode
                        ? h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => { setDraftContent(activeItem.content || ''); setEditMode(true) } }, t('sourceCode'))
                        : [
                            h('button', { key: 'c', type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => setEditMode(false) }, t('cancel')),
                            h('button', { key: 's', type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`, onClick: saveEditedMd }, t('save')),
                          ],
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`, onClick: () => deleteItem(activeItem) }, t('delete')),
                    ),
                  ),
                  editMode
                    ? h('textarea', { className: `${CN}__codeEditor`, rows: 20, value: draftContent, onChange: (e) => setDraftContent(e.target.value) })
                    : h(MarkdownViewer, { t, text: activeItem.content }),
                ),
              ),
            ),
      )
    }

    // =========================================================================
    // TAB 4: STYLE DISTILLATION & SKILL BUILDER (风格提炼)
    // =========================================================================
    function StyleSkillTab({
      t,
      rpc,
      models,
      activeProject,
      jobs = [],
      styleRevision = 0,
      breakdownRevision = 0,
      nowTs = Date.now(),
      onJobStarted,
      onCancelJob,
      onDismissJob,
      onClearFinishedJobs,
      onGoProjects,
      onUseSkillForScript,
      onCountsChanged,
    }) {
      const [breakdowns, setBreakdowns] = React.useState([])
      const [selectedDocIds, setSelectedDocIds] = React.useState([])
      const [uploadedDocs, setUploadedDocs] = React.useState([])
      const [skills, setSkills] = React.useState([])
      const [globalSkills, setGlobalSkills] = React.useState([])
      const [selectedSkillId, setSelectedSkillId] = React.useState('')
      const [skillName, setSkillName] = React.useState('')
      const [focus, setFocus] = React.useState('')
      const [modelId, setModelId] = React.useState('')
      const [exportToDsh, setExportToDsh] = React.useState(true)
      const [submitting, setSubmitting] = React.useState(false)
      const [error, setError] = React.useState('')
      const [editMode, setEditMode] = React.useState(false)
      const [draftContent, setDraftContent] = React.useState('')
      const [notice, setNotice] = React.useState('')

      const loadStyleData = React.useCallback((selectAllBreakdowns = false) => {
        if (!activeProject?.id) return
        void Promise.all([
          callRpc(rpc, 'listBreakdowns', { projectId: activeProject.id }),
          callRpc(rpc, 'listSkills', { projectId: activeProject.id }),
        ]).then(([bdRes, skRes]) => {
          const bdList = bdRes.items || []
          setBreakdowns(bdList)
          if (selectAllBreakdowns) {
            setSelectedDocIds(bdList.map((b) => b.id))
          } else {
            setSelectedDocIds((prev) => {
              const valid = prev.filter((id) => bdList.some((b) => b.id === id))
              return valid.length > 0 ? valid : bdList.map((b) => b.id)
            })
          }
          const skList = skRes.items || []
          const gList = skRes.globalItems || []
          setSkills(skList)
          setGlobalSkills(gList)
          const first = skList[0] || gList[0] || null
          setSelectedSkillId((prev) => ([...skList, ...gList].some((s) => s.id === prev) ? prev : (first?.id || '')))
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }, [rpc, activeProject?.id, t])

      React.useEffect(() => {
        if (!activeProject?.id) return
        const preferred = activeProject.defaultModels?.text
          || models.find((m) => m.role === 'text' || m.role === 'multimodal')?.id
          || models[0]?.id
          || ''
        setModelId((prev) => (models.some((m) => m.id === prev) ? prev : preferred))
        loadStyleData(true)
      }, [activeProject?.id, activeProject?.defaultModels?.text, models, loadStyleData])

      React.useEffect(() => {
        if (styleRevision > 0 || breakdownRevision > 0) loadStyleData(false)
      }, [styleRevision, breakdownRevision, loadStyleData])

      if (!activeProject) return h(RequireProjectEmpty, { t, onGoProjects })

      const allSkills = [...skills, ...globalSkills]
      const activeSkill = allSkills.find((s) => s.id === selectedSkillId) || allSkills[0] || null
      const modelOptions = modelOptionsFor(models, ['text', 'multimodal'])
      const projectJobs = Array.isArray(jobs)
        ? jobs.filter((j) => j.projectId === activeProject.id && j.type === 'style')
        : []

      const toggleDoc = (id) => {
        setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
      }

      const onUploadManualDocs = (event) => {
        const files = Array.from(event.target.files || [])
        if (files.length === 0) return
        void Promise.all(files.map(async (f) => ({
          id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: f.name,
          content: await readFileAsText(f),
        }))).then((loaded) => {
          setUploadedDocs((prev) => [...prev, ...loaded])
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }

      const runDistill = () => {
        if (submitting) return
        if (!modelId) { setError(t('noModelsHint')); return }
        if (!skillName.trim()) { setError('请先填写风格 Skill 名称。'); return }
        if (selectedDocIds.length === 0 && uploadedDocs.length === 0) {
          setError('请至少勾选一篇拉片文档或手动上传参考文档。')
          return
        }
        setSubmitting(true)
        setError('')
        setNotice('')
        void callRpc(rpc, 'startStyleJob', {
          projectId: activeProject.id,
          modelId,
          skillName: skillName.trim(),
          focus: focus.trim(),
          breakdownIds: selectedDocIds,
          uploadedDocs: uploadedDocs.map((d) => ({ title: d.title, content: d.content })),
          exportToDsh,
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setNotice(t('styleSubmittedNotice'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setSubmitting(false))
      }

      const viewStyleResult = (job) => {
        const resultId = job?.result?.id
        if (!resultId) return
        if (allSkills.some((s) => s.id === resultId)) {
          setSelectedSkillId(resultId)
          setEditMode(false)
          return
        }
        void callRpc(rpc, 'listSkills', { projectId: activeProject.id })
          .then((skRes) => {
            setSkills(skRes.items || [])
            setGlobalSkills(skRes.globalItems || [])
            setSelectedSkillId(resultId)
            setEditMode(false)
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const saveSkillChanges = (forceExport = false) => {
        if (!activeSkill) return
        void callRpc(rpc, 'saveSkill', {
          projectId: activeProject.id,
          id: activeSkill.scope === 'project' ? activeSkill.id : '',
          name: activeSkill.name,
          content: editMode ? draftContent : activeSkill.content,
          exportToDsh: forceExport || Boolean(activeSkill.exportedPath),
        }).then((updated) => {
          setSkills((prev) => [updated, ...prev.filter((s) => s.id !== updated.id)])
          setSelectedSkillId(updated.id)
          setEditMode(false)
          setNotice(forceExport && updated.exportedPath ? `已导出至 ${updated.exportedPath}` : t('saved'))
          onCountsChanged()
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }

      const deleteSkillItem = (skill) => {
        if (skill.scope !== 'project') return
        void callRpc(rpc, 'deleteSkill', { projectId: activeProject.id, skillId: skill.id })
          .then((res) => {
            setSkills((prev) => prev.filter((s) => s.id !== skill.id))
            if (res?.deletedExportedPath) {
              setGlobalSkills((prev) => prev.filter((g) => g.filePath !== res.deletedExportedPath && g.exportedPath !== res.deletedExportedPath))
              setNotice(`已删除风格及关联 DSH Skill（${res.deletedExportedPath}）`)
            } else {
              setNotice('')
            }
            if (selectedSkillId === skill.id) {
              setSelectedSkillId('')
              setEditMode(false)
            }
            onCountsChanged()
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('styleTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('styleDesc')),
          ),
        ),
        h('div', { className: `${CN}__panel` },
          h('div', { className: `${CN}__formGrid2` },
            h('div', { className: `${CN}__field` },
              h('div', { className: `${CN}__rowBetween` },
                h('label', null, `${t('selectBreakdowns')} (${selectedDocIds.length}/${breakdowns.length})`),
                breakdowns.length > 0 && h('div', { className: `${CN}__rowActions` },
                  h('button', { type: 'button', className: `${CN}__linkBtn`, onClick: () => setSelectedDocIds(breakdowns.map((b) => b.id)) }, t('selectAll')),
                  h('button', { type: 'button', className: `${CN}__linkBtn`, onClick: () => setSelectedDocIds([]) }, t('clearAll')),
                ),
              ),
              breakdowns.length === 0
                ? h('p', { className: `${CN}__hint` }, '当前项目暂无拉片文档，可直接使用右侧上传手动文档。')
                : h('div', { className: `${CN}__checkList` }, breakdowns.map((bd) =>
                    h('label', { key: bd.id, className: `${CN}__checkboxRow` },
                      h('input', { type: 'checkbox', checked: selectedDocIds.includes(bd.id), onChange: () => toggleDoc(bd.id) }),
                      h('span', null, bd.title),
                    ))),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('uploadExtraDocs')),
              h('label', { className: `${CN}__uploadBoxCompact` },
                h('input', { type: 'file', multiple: true, accept: '.md,.markdown,.txt,.json', onChange: onUploadManualDocs }),
                h('span', null, '+ 点击上传本地参考文档（可多选）'),
              ),
              uploadedDocs.length > 0 && h('div', { className: `${CN}__chips` }, uploadedDocs.map((doc) =>
                h('span', { key: doc.id, className: `${CN}__chipRemovable` },
                  h('span', null, doc.title),
                  h('button', { type: 'button', onClick: () => setUploadedDocs((prev) => prev.filter((x) => x.id !== doc.id)) }, '×')))),
            ),
          ),
          h('div', { className: `${CN}__formGrid2` },
            h('div', { className: `${CN}__field` },
              h('label', null, `${t('skillNameLabel')} *`),
              h('input', { type: 'text', value: skillName, disabled: submitting, placeholder: t('skillNamePlaceholder'), onChange: (e) => setSkillName(e.target.value) }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('selectModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: modelId, options: modelOptions, disabled: submitting, ariaLabel: t('selectModel'), onChange: setModelId }),
            ),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('styleFocusLabel')),
            h('textarea', { rows: 2, value: focus, disabled: submitting, placeholder: t('styleFocusPlaceholder'), onChange: (e) => setFocus(e.target.value) }),
          ),
          h('label', { className: `${CN}__checkboxRow` },
            h('input', { type: 'checkbox', checked: exportToDsh, onChange: (e) => setExportToDsh(e.target.checked) }),
            h('span', null, t('exportToDshSkill')),
          ),
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          notice && h('p', { className: `${CN}__success`, role: 'status' }, notice),
          h('div', { className: `${CN}__rowActions` },
            h('button', { type: 'button', className: `${CN}__button ${CN}__buttonPrimary`, disabled: submitting || models.length === 0, onClick: runDistill }, submitting ? t('submittingTask') : t('startDistill')),
          ),
        ),
        h(BackgroundJobsPanel, {
          t,
          title: t('styleJobsTitle'),
          jobs: projectJobs,
          nowTs,
          onCancelJob,
          onDismissJob,
          onClearFinished: typeof onClearFinishedJobs === 'function' ? () => onClearFinishedJobs(activeProject.id, 'style') : undefined,
          onViewResult: viewStyleResult,
        }),
        allSkills.length === 0
          ? h('div', { className: `${CN}__emptyCompact` }, h('p', null, t('skillEmpty')))
          : h('div', { className: `${CN}__split` },
              h('div', { className: `${CN}__listPane` },
                h('div', { className: `${CN}__listHeader` }, h('span', null, `${t('skillListTitle')} (${allSkills.length})`)),
                h('div', { className: `${CN}__listScroll` }, allSkills.map((sk) =>
                  h('div', {
                    key: sk.id,
                    role: 'button',
                    tabIndex: 0,
                    className: `${CN}__listItem ${activeSkill?.id === sk.id ? 'is-selected' : ''}`,
                    onClick: () => { setSelectedSkillId(sk.id); setEditMode(false) },
                  },
                  h('div', { className: `${CN}__listItemTitle` }, sk.name),
                  h('div', { className: `${CN}__listItemMeta` },
                    h('span', { className: `${CN}__badge` }, sk.scope === 'global' ? t('skillScopeGlobal') : t('skillScopeProject')),
                    sk.exportedPath && sk.scope === 'project' && h('span', { className: `${CN}__badge ${CN}__badgeDone` }, t('skillExportedTag')),
                  )))),
              ),
              h('div', { className: `${CN}__detailPane` },
                activeSkill && h('div', { className: `${CN}__detailScroll` },
                  h('div', { className: `${CN}__detailHeader` },
                    h('div', null,
                      h('h3', { className: `${CN}__detailTitle` }, activeSkill.name),
                      activeSkill.exportedPath && h('p', { className: `${CN}__hint` }, `DSH Skill 路径：${activeSkill.exportedPath}`),
                    ),
                    h('div', { className: `${CN}__rowActions` },
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`, onClick: () => onUseSkillForScript(activeSkill.id) }, t('nextToScript')),
                      activeSkill.scope === 'project' && h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => saveSkillChanges(true) }, t('exportNow')),
                      !editMode
                        ? h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => { setDraftContent(activeSkill.content || ''); setEditMode(true) } }, t('sourceCode'))
                        : [
                            h('button', { key: 'c', type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => setEditMode(false) }, t('cancel')),
                            h('button', { key: 's', type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`, onClick: () => saveSkillChanges(false) }, t('save')),
                          ],
                      activeSkill.scope === 'project' && h('button', {
                        type: 'button',
                        className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`,
                        title: activeSkill.exportedPath ? '将同时删除已导出的 DSH 全局 Skill' : undefined,
                        onClick: () => deleteSkillItem(activeSkill),
                      }, t('delete')),
                    ),
                  ),
                  editMode
                    ? h('textarea', { className: `${CN}__codeEditor`, rows: 20, value: draftContent, onChange: (e) => setDraftContent(e.target.value) })
                    : h(MarkdownViewer, { t, text: activeSkill.content }),
                ),
              ),
            ),
      )
    }

    // =========================================================================
    // TAB 5: SCRIPT WRITING (剧本创作)
    // =========================================================================
    function ScriptTab({
      t,
      rpc,
      models,
      activeProject,
      preselectedSkillId,
      jobs = [],
      scriptRevision = 0,
      styleRevision = 0,
      nowTs = Date.now(),
      onJobStarted,
      onCancelJob,
      onDismissJob,
      onClearFinishedJobs,
      onGoProjects,
      onSendToStoryboard,
      onCountsChanged,
    }) {
      const [skills, setSkills] = React.useState([])
      const [scripts, setScripts] = React.useState([])
      const [selectedScriptId, setSelectedScriptId] = React.useState('')
      const [scriptMode, setScriptMode] = React.useState('auto')
      const [skillId, setSkillId] = React.useState(preselectedSkillId || '')
      const [modelId, setModelId] = React.useState('')
      const [title, setTitle] = React.useState('')
      const [concept, setConcept] = React.useState('')
      const [targetDuration, setTargetDuration] = React.useState('')
      const [charactersHint, setCharactersHint] = React.useState('')
      const [extraRequirements, setExtraRequirements] = React.useState('')
      const [submitting, setSubmitting] = React.useState(false)
      const [submittingRevise, setSubmittingRevise] = React.useState(false)
      const [reviseFeedback, setReviseFeedback] = React.useState('')
      const [editMode, setEditMode] = React.useState(false)
      const [draftContent, setDraftContent] = React.useState('')
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')

      React.useEffect(() => {
        if (preselectedSkillId) setSkillId(preselectedSkillId)
      }, [preselectedSkillId])

      const loadScriptData = React.useCallback(() => {
        if (!activeProject?.id) return
        void Promise.all([
          callRpc(rpc, 'listSkills', { projectId: activeProject.id }),
          callRpc(rpc, 'listScripts', { projectId: activeProject.id }),
        ]).then(([skRes, scRes]) => {
          const mergedSkills = [...(skRes.items || []), ...(skRes.globalItems || [])]
          setSkills(mergedSkills)
          const scList = scRes.items || []
          setScripts(scList)
          setSelectedScriptId((prev) => (scList.some((x) => x.id === prev) ? prev : (scList[0]?.id || '')))
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }, [rpc, activeProject?.id, t])

      React.useEffect(() => {
        if (!activeProject?.id) return
        const preferred = activeProject.defaultModels?.text
          || models.find((m) => m.role === 'text' || m.role === 'multimodal')?.id
          || models[0]?.id
          || ''
        setModelId((prev) => (models.some((m) => m.id === prev) ? prev : preferred))
        loadScriptData()
      }, [activeProject?.id, activeProject?.defaultModels?.text, models, loadScriptData])

      React.useEffect(() => {
        if (scriptRevision > 0 || styleRevision > 0) loadScriptData()
      }, [scriptRevision, styleRevision, loadScriptData])

      if (!activeProject) return h(RequireProjectEmpty, { t, onGoProjects })

      const activeScript = scripts.find((s) => s.id === selectedScriptId) || scripts[0] || null
      const modelOptions = modelOptionsFor(models, ['text', 'multimodal'])
      const skillOptions = [
        { value: '', label: t('noSkillOption') },
        ...skills.map((s) => ({ value: s.id, label: `${s.name}${s.scope === 'global' ? ' [全局]' : ''}` })),
      ]
      const projectJobs = Array.isArray(jobs)
        ? jobs.filter((j) => j.projectId === activeProject.id && j.type === 'script')
        : []

      const runGenerate = () => {
        if (submitting) return
        if (!modelId) { setError(t('noModelsHint')); return }
        const isAuto = scriptMode === 'auto'
        if (!isAuto && !concept.trim()) { setError('请先填写你的故事构思或创意。'); return }
        setSubmitting(true)
        setError('')
        setNotice('')
        void callRpc(rpc, 'startScriptJob', {
          projectId: activeProject.id,
          modelId,
          skillId,
          autoMode: isAuto,
          title: isAuto ? '' : title.trim(),
          concept: isAuto ? '' : concept.trim(),
          targetDuration: isAuto ? '' : targetDuration.trim(),
          charactersHint: isAuto ? '' : charactersHint.trim(),
          extraRequirements: extraRequirements.trim(),
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setNotice(t('scriptSubmittedNotice'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setSubmitting(false))
      }

      const runRevise = () => {
        if (!activeScript || submittingRevise || !reviseFeedback.trim() || !modelId) return
        setSubmittingRevise(true)
        setError('')
        setNotice('')
        void callRpc(rpc, 'startReviseScriptJob', {
          projectId: activeProject.id,
          scriptId: activeScript.id,
          modelId,
          feedback: reviseFeedback.trim(),
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setReviseFeedback('')
            setNotice(t('reviseSubmittedNotice'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setSubmittingRevise(false))
      }

      const viewScriptResult = (job) => {
        const resultId = job?.result?.id
        if (!resultId) return
        if (scripts.some((s) => s.id === resultId)) {
          setSelectedScriptId(resultId)
          setEditMode(false)
          return
        }
        void callRpc(rpc, 'listScripts', { projectId: activeProject.id })
          .then((scRes) => {
            setScripts(scRes.items || [])
            setSelectedScriptId(resultId)
            setEditMode(false)
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const saveManualScript = () => {
        if (!activeScript) return
        void callRpc(rpc, 'saveScript', {
          projectId: activeProject.id,
          id: activeScript.id,
          title: activeScript.title,
          content: draftContent,
        }).then((updated) => {
          setScripts((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
          setEditMode(false)
          setNotice(t('saved'))
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }

      const deleteScriptItem = (sc) => {
        void callRpc(rpc, 'deleteScript', { projectId: activeProject.id, scriptId: sc.id })
          .then(() => {
            setScripts((prev) => {
              const next = prev.filter((s) => s.id !== sc.id)
              if (selectedScriptId === sc.id) setSelectedScriptId(next[0]?.id || '')
              return next
            })
            onCountsChanged()
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('scriptTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('scriptDesc')),
          ),
        ),
        h('div', { className: `${CN}__panel` },
          h('div', { className: `${CN}__segmented` },
            h('button', { type: 'button', className: `${CN}__segBtn ${scriptMode === 'auto' ? 'is-active' : ''}`, onClick: () => setScriptMode('auto') }, t('scriptModeAuto')),
            h('button', { type: 'button', className: `${CN}__segBtn ${scriptMode === 'custom' ? 'is-active' : ''}`, onClick: () => setScriptMode('custom') }, t('scriptModeCustom')),
          ),
          scriptMode === 'auto' && h('p', { className: `${CN}__hint` }, t('scriptAutoHint')),
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('chooseSkill')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: skillId, options: skillOptions, disabled: submitting, ariaLabel: t('chooseSkill'), onChange: setSkillId }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('selectModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: modelId, options: modelOptions, disabled: submitting, ariaLabel: t('selectModel'), onChange: setModelId }),
            ),
            scriptMode === 'custom' && h('div', { className: `${CN}__field` },
              h('label', null, t('scriptDurationLabel')),
              h('input', { type: 'text', value: targetDuration, disabled: submitting, placeholder: t('scriptDurationPlaceholder'), onChange: (e) => setTargetDuration(e.target.value) }),
            ),
          ),
          scriptMode === 'custom' && [
            h('div', { key: 'row1', className: `${CN}__formGrid2` },
              h('div', { className: `${CN}__field` },
                h('label', null, t('scriptNameLabel')),
                h('input', { type: 'text', value: title, disabled: submitting, placeholder: t('scriptNamePlaceholder'), onChange: (e) => setTitle(e.target.value) }),
              ),
              h('div', { className: `${CN}__field` },
                h('label', null, t('scriptCharsHintLabel')),
                h('input', { type: 'text', value: charactersHint, disabled: submitting, placeholder: t('scriptCharsHintPlaceholder'), onChange: (e) => setCharactersHint(e.target.value) }),
              ),
            ),
            h('div', { key: 'concept', className: `${CN}__field` },
              h('label', null, `${t('scriptConceptLabel')} *`),
              h('textarea', { rows: 3, value: concept, disabled: submitting, placeholder: t('scriptConceptPlaceholder'), onChange: (e) => setConcept(e.target.value) }),
            ),
          ],
          h('div', { className: `${CN}__field` },
            h('label', null, t('scriptExtraLabel')),
            h('input', { type: 'text', value: extraRequirements, disabled: submitting, onChange: (e) => setExtraRequirements(e.target.value) }),
          ),
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          notice && h('p', { className: `${CN}__success`, role: 'status' }, notice),
          h('div', { className: `${CN}__rowActions` },
            h('button', { type: 'button', className: `${CN}__button ${CN}__buttonPrimary`, disabled: submitting || models.length === 0, onClick: runGenerate }, submitting ? t('submittingTask') : t('generateScript')),
          ),
        ),
        h(BackgroundJobsPanel, {
          t,
          title: t('scriptJobsTitle'),
          jobs: projectJobs,
          nowTs,
          onCancelJob,
          onDismissJob,
          onClearFinished: typeof onClearFinishedJobs === 'function' ? () => onClearFinishedJobs(activeProject.id, 'script') : undefined,
          onViewResult: viewScriptResult,
        }),
        scripts.length === 0
          ? h('div', { className: `${CN}__emptyCompact` }, h('p', null, t('scriptEmpty')))
          : h('div', { className: `${CN}__split` },
              h('div', { className: `${CN}__listPane` },
                h('div', { className: `${CN}__listHeader` }, h('span', null, `${t('scriptListTitle')} (${scripts.length})`)),
                h('div', { className: `${CN}__listScroll` }, scripts.map((sc) =>
                  h('div', {
                    key: sc.id,
                    role: 'button',
                    tabIndex: 0,
                    className: `${CN}__listItem ${activeScript?.id === sc.id ? 'is-selected' : ''}`,
                    onClick: () => { setSelectedScriptId(sc.id); setEditMode(false) },
                  },
                  h('div', { className: `${CN}__listItemTitle` }, sc.title),
                  h('div', { className: `${CN}__listItemMeta` },
                    sc.skillName && h('span', { className: `${CN}__badge ${CN}__badgeActive` }, sc.skillName),
                    h('span', null, formatDate(sc.updatedAt)),
                  )))),
              ),
              h('div', { className: `${CN}__detailPane` },
                activeScript && h('div', { className: `${CN}__detailScroll` },
                  h('div', { className: `${CN}__detailHeader` },
                    h('div', null,
                      h('h3', { className: `${CN}__detailTitle` }, activeScript.title),
                      activeScript.skillName && h('span', { className: `${CN}__badge ${CN}__badgeActive` }, `风格：${activeScript.skillName}`),
                    ),
                    h('div', { className: `${CN}__rowActions` },
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`, onClick: () => onSendToStoryboard(activeScript.id) }, t('nextToStoryboard')),
                      !editMode
                        ? h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => { setDraftContent(activeScript.content || ''); setEditMode(true) } }, t('sourceCode'))
                        : [
                            h('button', { key: 'c', type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => setEditMode(false) }, t('cancel')),
                            h('button', { key: 's', type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`, onClick: saveManualScript }, t('save')),
                          ],
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`, onClick: () => deleteScriptItem(activeScript) }, t('delete')),
                    ),
                  ),
                  h('div', { className: `${CN}__reviseBar` },
                    h('input', {
                      type: 'text', value: reviseFeedback, disabled: submittingRevise,
                      placeholder: t('revisePlaceholder'),
                      onChange: (e) => setReviseFeedback(e.target.value),
                    }),
                    h('button', {
                      type: 'button', className: `${CN}__button ${CN}__buttonSm`,
                      disabled: submittingRevise || !reviseFeedback.trim() || !modelId,
                      onClick: runRevise,
                    }, submittingRevise ? t('submittingTask') : t('reviseBtn')),
                  ),
                  editMode
                    ? h('textarea', { className: `${CN}__codeEditor`, rows: 20, value: draftContent, onChange: (e) => setDraftContent(e.target.value) })
                    : h(MarkdownViewer, { t, text: activeScript.content }),
                ),
              ),
            ),
      )
    }

    // =========================================================================
    // TAB 6: SHOT BREAKDOWN (镜头拆分)
    // =========================================================================
    function StoryboardTab({
      t,
      rpc,
      models,
      activeProject,
      preselectedScriptId,
      jobs = [],
      storyboardRevision = 0,
      scriptRevision = 0,
      nowTs = Date.now(),
      onJobStarted,
      onCancelJob,
      onDismissJob,
      onClearFinishedJobs,
      onGoProjects,
      onSendToAssets,
      onCountsChanged,
    }) {
      const [scripts, setScripts] = React.useState([])
      const [storyboards, setStoryboards] = React.useState([])
      const [selectedSbId, setSelectedSbId] = React.useState('')
      const [scriptId, setScriptId] = React.useState(preselectedScriptId || '')
      const [customScript, setCustomScript] = React.useState('')
      const [modelId, setModelId] = React.useState('')
      const [granularity, setGranularity] = React.useState('standard')
      const [extraRequirements, setExtraRequirements] = React.useState('')
      const [viewMode, setViewMode] = React.useState('cards') // 'cards' | 'markdown'
      const [submitting, setSubmitting] = React.useState(false)
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [editingShots, setEditingShots] = React.useState(null)

      React.useEffect(() => {
        if (preselectedScriptId) setScriptId(preselectedScriptId)
      }, [preselectedScriptId])

      const loadStoryboardData = React.useCallback(() => {
        if (!activeProject?.id) return
        void Promise.all([
          callRpc(rpc, 'listScripts', { projectId: activeProject.id }),
          callRpc(rpc, 'listStoryboards', { projectId: activeProject.id }),
        ]).then(([scRes, sbRes]) => {
          const scList = scRes.items || []
          setScripts(scList)
          if (!preselectedScriptId && scList.length > 0) {
            setScriptId((prev) => (prev === '__custom__' || scList.some((x) => x.id === prev) ? prev : scList[0].id))
          }
          const sbList = sbRes.items || []
          setStoryboards(sbList)
          setSelectedSbId((prev) => (sbList.some((x) => x.id === prev) ? prev : (sbList[0]?.id || '')))
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }, [rpc, activeProject?.id, preselectedScriptId, t])

      React.useEffect(() => {
        if (!activeProject?.id) return
        const preferred = activeProject.defaultModels?.text
          || models.find((m) => m.role === 'text' || m.role === 'multimodal')?.id
          || models[0]?.id
          || ''
        setModelId((prev) => (models.some((m) => m.id === prev) ? prev : preferred))
        loadStoryboardData()
      }, [activeProject?.id, activeProject?.defaultModels?.text, models, loadStoryboardData])

      React.useEffect(() => {
        if (storyboardRevision > 0 || scriptRevision > 0) loadStoryboardData()
      }, [storyboardRevision, scriptRevision, loadStoryboardData])

      if (!activeProject) return h(RequireProjectEmpty, { t, onGoProjects })

      const activeSb = storyboards.find((s) => s.id === selectedSbId) || storyboards[0] || null
      const shots = editingShots ?? (activeSb?.shots || [])
      const modelOptions = modelOptionsFor(models, ['text', 'multimodal'])
      const scriptOptions = [
        ...scripts.map((s) => ({ value: s.id, label: s.title })),
        { value: '__custom__', label: t('customScriptOption') },
      ]
      const projectJobs = Array.isArray(jobs)
        ? jobs.filter((j) => j.projectId === activeProject.id && j.type === 'storyboard')
        : []

      const runGenerate = () => {
        if (submitting) return
        if (!modelId) { setError(t('noModelsHint')); return }
        const useCustom = scriptId === '__custom__' || scripts.length === 0
        if (useCustom && !customScript.trim()) { setError('请先选择剧本或输入剧本文本。'); return }
        setSubmitting(true)
        setError('')
        setNotice('')
        void callRpc(rpc, 'startStoryboardJob', {
          projectId: activeProject.id,
          modelId,
          scriptId: useCustom ? '' : scriptId,
          scriptContent: useCustom ? customScript : '',
          granularity,
          extraRequirements: extraRequirements.trim(),
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setNotice(t('storyboardSubmittedNotice'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setSubmitting(false))
      }

      const viewStoryboardResult = (job) => {
        const resultId = job?.result?.id
        if (!resultId) return
        if (storyboards.some((x) => x.id === resultId)) {
          setSelectedSbId(resultId)
          setEditingShots(null)
          return
        }
        void callRpc(rpc, 'listStoryboards', { projectId: activeProject.id })
          .then((sbRes) => {
            setStoryboards(sbRes.items || [])
            setSelectedSbId(resultId)
            setEditingShots(null)
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const updateShotField = (index, key, value) => {
        const base = editingShots ? [...editingShots] : [...(activeSb?.shots || [])]
        base[index] = { ...base[index], [key]: value }
        setEditingShots(base)
      }

      const addEmptyShot = () => {
        const base = editingShots ? [...editingShots] : [...(activeSb?.shots || [])]
        base.push({
          id: `shot-${Date.now()}`,
          shotNumber: `S${String(base.length + 1).padStart(2, '0')}`,
          scene: '',
          durationSec: 3,
          shotSize: '中景',
          cameraAngle: '平视',
          cameraMovement: '固定',
          visualDescription: '',
          lightingColor: '',
          dialogue: '',
          audioSfx: '',
          characters: [],
          props: [],
          location: '',
          imagePrompt: '',
        })
        setEditingShots(base)
      }

      const removeShot = (idx) => {
        const base = editingShots ? [...editingShots] : [...(activeSb?.shots || [])]
        base.splice(idx, 1)
        setEditingShots(base)
      }

      const saveShotEdits = () => {
        if (!activeSb || !editingShots) return
        void callRpc(rpc, 'saveStoryboard', {
          projectId: activeProject.id,
          id: activeSb.id,
          title: activeSb.title,
          scriptId: activeSb.scriptId,
          scriptTitle: activeSb.scriptTitle,
          summary: activeSb.summary,
          shots: editingShots,
        }).then((updated) => {
          setStoryboards((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
          setEditingShots(null)
          setNotice(t('saved'))
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }

      const deleteSb = (sb) => {
        void callRpc(rpc, 'deleteStoryboard', { projectId: activeProject.id, storyboardId: sb.id })
          .then(() => {
            setStoryboards((prev) => {
              const next = prev.filter((x) => x.id !== sb.id)
              if (selectedSbId === sb.id) setSelectedSbId(next[0]?.id || '')
              return next
            })
            setEditingShots(null)
            onCountsChanged()
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('storyboardTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('storyboardDesc')),
          ),
        ),
        h('div', { className: `${CN}__panel` },
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('chooseScript')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: scriptId || '__custom__', options: scriptOptions, disabled: submitting, ariaLabel: t('chooseScript'), onChange: setScriptId }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('selectModel')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: modelId, options: modelOptions, disabled: submitting, ariaLabel: t('selectModel'), onChange: setModelId }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('storyboardGranularity')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: granularity,
                disabled: submitting,
                ariaLabel: t('storyboardGranularity'),
                options: [
                  { value: 'standard', label: t('granularityStandard') },
                  { value: 'detailed', label: t('granularityDetailed') },
                  { value: 'compact', label: t('granularityCompact') },
                ],
                onChange: setGranularity,
              }),
            ),
          ),
          (scriptId === '__custom__' || scripts.length === 0) && h('div', { className: `${CN}__field` },
            h('label', null, t('customScriptOption')),
            h('textarea', { rows: 4, value: customScript, disabled: submitting, placeholder: '粘贴需要拆分镜头的剧本内容…', onChange: (e) => setCustomScript(e.target.value) }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('storyboardExtra')),
            h('input', { type: 'text', value: extraRequirements, disabled: submitting, placeholder: '例如：强化特写情绪镜头、每个镜头不超过 4 秒…', onChange: (e) => setExtraRequirements(e.target.value) }),
          ),
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          notice && h('p', { className: `${CN}__success`, role: 'status' }, notice),
          h('div', { className: `${CN}__rowActions` },
            h('button', { type: 'button', className: `${CN}__button ${CN}__buttonPrimary`, disabled: submitting || models.length === 0, onClick: runGenerate }, submitting ? t('submittingTask') : t('generateStoryboard')),
          ),
        ),
        h(BackgroundJobsPanel, {
          t,
          title: t('storyboardJobsTitle'),
          jobs: projectJobs,
          nowTs,
          onCancelJob,
          onDismissJob,
          onClearFinished: typeof onClearFinishedJobs === 'function' ? () => onClearFinishedJobs(activeProject.id, 'storyboard') : undefined,
          onViewResult: viewStoryboardResult,
        }),
        storyboards.length === 0
          ? h('div', { className: `${CN}__emptyCompact` }, h('p', null, t('storyboardEmpty')))
          : h('div', { className: `${CN}__split` },
              h('div', { className: `${CN}__listPane` },
                h('div', { className: `${CN}__listHeader` }, h('span', null, `${t('storyboardListTitle')} (${storyboards.length})`)),
                h('div', { className: `${CN}__listScroll` }, storyboards.map((sb) =>
                  h('div', {
                    key: sb.id,
                    role: 'button',
                    tabIndex: 0,
                    className: `${CN}__listItem ${activeSb?.id === sb.id ? 'is-selected' : ''}`,
                    onClick: () => { setSelectedSbId(sb.id); setEditingShots(null) },
                  },
                  h('div', { className: `${CN}__listItemTitle` }, sb.title),
                  h('div', { className: `${CN}__listItemMeta` },
                    h('span', { className: `${CN}__badge` }, `${sb.shots?.length ?? sb.shotCount ?? 0} 镜头`),
                    h('span', null, formatDate(sb.updatedAt)),
                  )))),
              ),
              h('div', { className: `${CN}__detailPane` },
                activeSb && h('div', { className: `${CN}__detailScroll` },
                  h('div', { className: `${CN}__detailHeader` },
                    h('div', null,
                      h('h3', { className: `${CN}__detailTitle` }, activeSb.title),
                      activeSb.summary && h('p', { className: `${CN}__hint` }, activeSb.summary),
                    ),
                    h('div', { className: `${CN}__rowActions` },
                      h('button', {
                        type: 'button',
                        className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`,
                        onClick: () => onSendToAssets({ scriptId: activeSb.scriptId || '', storyboardId: activeSb.id }),
                      }, t('nextToAssets')),
                      h('button', {
                        type: 'button',
                        className: `${CN}__button ${CN}__buttonSm`,
                        onClick: () => setViewMode((v) => (v === 'cards' ? 'markdown' : 'cards')),
                      }, viewMode === 'cards' ? t('viewMarkdown') : t('viewCards')),
                      viewMode === 'cards' && h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: addEmptyShot }, `+ ${t('addShot')}`),
                      editingShots && h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`, onClick: saveShotEdits }, t('saveShots')),
                      h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`, onClick: () => deleteSb(activeSb) }, t('delete')),
                    ),
                  ),
                  viewMode === 'markdown'
                    ? h(MarkdownViewer, { t, text: activeSb.markdown })
                    : h('div', { className: `${CN}__shotList` }, shots.map((shot, idx) =>
                        h('div', { key: shot.id || idx, className: `${CN}__shotCard` },
                          h('div', { className: `${CN}__shotTop` },
                            h('div', { className: `${CN}__cardTitleRow` },
                              h('strong', { className: `${CN}__shotNo` }, shot.shotNumber || `S${idx + 1}`),
                              shot.scene && h('span', { className: `${CN}__badge` }, shot.scene),
                              shot.shotSize && h('span', { className: `${CN}__badge ${CN}__badgeActive` }, shot.shotSize),
                              h('span', { className: `${CN}__badge` }, `${shot.durationSec ?? 3}s`),
                              (shot.cameraAngle || shot.cameraMovement) && h('span', { className: `${CN}__badge` }, [shot.cameraAngle, shot.cameraMovement].filter(Boolean).join(' · ')),
                            ),
                            h('button', { type: 'button', className: `${CN}__linkBtn ${CN}__dangerText`, onClick: () => removeShot(idx) }, t('delete')),
                          ),
                          h('textarea', {
                            className: `${CN}__shotInput`,
                            rows: 2,
                            value: shot.visualDescription || '',
                            placeholder: '画面与动作描述…',
                            onChange: (e) => updateShotField(idx, 'visualDescription', e.target.value),
                          }),
                          h('div', { className: `${CN}__shotMetaGrid` },
                            h('div', null, h('span', { className: `${CN}__miniLabel` }, '光影色彩'), h('input', { type: 'text', value: shot.lightingColor || '', onChange: (e) => updateShotField(idx, 'lightingColor', e.target.value) })),
                            h('div', null, h('span', { className: `${CN}__miniLabel` }, '台词 / 旁白'), h('input', { type: 'text', value: shot.dialogue || '', onChange: (e) => updateShotField(idx, 'dialogue', e.target.value) })),
                            h('div', null, h('span', { className: `${CN}__miniLabel` }, '音效 / BGM'), h('input', { type: 'text', value: shot.audioSfx || '', onChange: (e) => updateShotField(idx, 'audioSfx', e.target.value) })),
                          ),
                          (shot.characters?.length > 0 || shot.props?.length > 0 || shot.location) && h('div', { className: `${CN}__chips` },
                            shot.location && h('span', { className: `${CN}__chipStatic` }, `场景：${shot.location}`),
                            ...(shot.characters || []).map((c, ci) => h('span', { key: `c-${ci}`, className: `${CN}__chipStatic` }, `角色：${c}`)),
                            ...(shot.props || []).map((p, pi) => h('span', { key: `p-${pi}`, className: `${CN}__chipStatic` }, `道具：${p}`)),
                          ),
                        ))),
                ),
              ),
            ),
      )
    }

    // =========================================================================
    // TAB 7: VISUAL ASSET CREATION (资产创作)
    // =========================================================================
    function AssetThumb({ rpc, projectId, filePath, alt, cachedSrc, onCache, onZoom }) {
      const [src, setSrc] = React.useState(cachedSrc || '')
      const [failed, setFailed] = React.useState(false)

      React.useEffect(() => {
        if (cachedSrc) { setSrc(cachedSrc); return }
        if (!filePath || !projectId) return
        let cancelled = false
        setFailed(false)
        void callRpc(rpc, 'readAssetImage', { projectId, filePath })
          .then((res) => {
            if (cancelled) return
            const url = `data:${res.mediaType};base64,${res.dataBase64}`
            setSrc(url)
            onCache(filePath, url)
          })
          .catch(() => { if (!cancelled) setFailed(true) })
        return () => { cancelled = true }
      }, [rpc, projectId, filePath, cachedSrc, onCache])

      if (failed) return h('div', { className: `${CN}__assetThumbPlaceholder` }, '图片加载失败')
      if (!src) return h('div', { className: `${CN}__assetThumbPlaceholder` }, '加载中…')
      return h('button', {
        type: 'button',
        className: `${CN}__assetThumbBtn`,
        onClick: () => onZoom(src, alt),
      }, h('img', { src, alt, className: `${CN}__assetThumbImg` }))
    }

    function AssetsTab({
      t,
      rpc,
      models,
      activeProject,
      preselectedRefs,
      jobs = [],
      assetsRevision = 0,
      scriptRevision = 0,
      storyboardRevision = 0,
      nowTs = Date.now(),
      onJobStarted,
      onCancelJob,
      onDismissJob,
      onClearFinishedJobs,
      onGoProjects,
      onCountsChanged,
    }) {
      const [scripts, setScripts] = React.useState([])
      const [storyboards, setStoryboards] = React.useState([])
      const [skills, setSkills] = React.useState([])
      const [assets, setAssets] = React.useState([])
      const [scriptId, setScriptId] = React.useState(preselectedRefs?.scriptId || '')
      const [storyboardId, setStoryboardId] = React.useState(preselectedRefs?.storyboardId || '')
      const [skillId, setSkillId] = React.useState('')
      const [textModelId, setTextModelId] = React.useState('')
      const [imageModelId, setImageModelId] = React.useState('')
      const [size, setSize] = React.useState('auto')
      const [quality, setQuality] = React.useState('auto')
      const [extractCats, setExtractCats] = React.useState(['character', 'turnaround', 'prop', 'scene'])
      const [extraRequirements, setExtraRequirements] = React.useState('')
      const [filterCat, setFilterCat] = React.useState('all')
      const [submittingExtract, setSubmittingExtract] = React.useState(false)
      const [submittingIds, setSubmittingIds] = React.useState({})
      const [submittingBatch, setSubmittingBatch] = React.useState(false)
      const [refSelection, setRefSelection] = React.useState({}) // assetId -> referenceAssetPath
      const [refUploads, setRefUploads] = React.useState({}) // assetId -> dataUrl
      const [imageCache, setImageCache] = React.useState({})
      const [lightbox, setLightbox] = React.useState({ open: false, src: '', alt: '' })
      const [editModal, setEditModal] = React.useState({ open: false, asset: null })
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')

      // Manual / edit modal fields
      const [edName, setEdName] = React.useState('')
      const [edCat, setEdCat] = React.useState('character')
      const [edAspect, setEdAspect] = React.useState('1:1')
      const [edDesc, setEdDesc] = React.useState('')
      const [edPrompt, setEdPrompt] = React.useState('')
      const [edNeg, setEdNeg] = React.useState('')
      const editFormId = React.useId()

      const cacheImage = React.useCallback((filePath, dataUrl) => {
        setImageCache((prev) => (prev[filePath] ? prev : { ...prev, [filePath]: dataUrl }))
      }, [])

      React.useEffect(() => {
        if (preselectedRefs?.scriptId) setScriptId(preselectedRefs.scriptId)
        if (preselectedRefs?.storyboardId) setStoryboardId(preselectedRefs.storyboardId)
      }, [preselectedRefs?.scriptId, preselectedRefs?.storyboardId])

      const loadAssetsData = React.useCallback(() => {
        if (!activeProject?.id) return
        void Promise.all([
          callRpc(rpc, 'listScripts', { projectId: activeProject.id }),
          callRpc(rpc, 'listStoryboards', { projectId: activeProject.id }),
          callRpc(rpc, 'listSkills', { projectId: activeProject.id }),
          callRpc(rpc, 'listAssets', { projectId: activeProject.id }),
        ]).then(([scRes, sbRes, skRes, asRes]) => {
          const scList = scRes.items || []
          const sbList = sbRes.items || []
          setScripts(scList)
          setStoryboards(sbList)
          setSkills([...(skRes.items || []), ...(skRes.globalItems || [])])
          setAssets(asRes.items || [])
          if (!preselectedRefs?.scriptId && scList[0]) setScriptId((prev) => prev || scList[0].id)
          if (!preselectedRefs?.storyboardId && sbList[0]) setStoryboardId((prev) => prev || sbList[0].id)
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }, [rpc, activeProject?.id, preselectedRefs?.scriptId, preselectedRefs?.storyboardId, t])

      React.useEffect(() => {
        if (!activeProject?.id) return
        const defText = activeProject.defaultModels?.text
          || models.find((m) => m.role === 'text' || m.role === 'multimodal')?.id
          || models[0]?.id || ''
        const defImg = activeProject.defaultModels?.image
          || models.find((m) => m.role === 'image' || /image/.test(m.apiFormat || ''))?.id
          || models[0]?.id || ''
        setTextModelId((prev) => (models.some((m) => m.id === prev) ? prev : defText))
        setImageModelId((prev) => (models.some((m) => m.id === prev) ? prev : defImg))
        loadAssetsData()
      }, [activeProject?.id, activeProject?.defaultModels?.text, activeProject?.defaultModels?.image, models, loadAssetsData])

      React.useEffect(() => {
        if (assetsRevision > 0 || scriptRevision > 0 || storyboardRevision > 0) loadAssetsData()
      }, [assetsRevision, scriptRevision, storyboardRevision, loadAssetsData])

      if (!activeProject) return h(RequireProjectEmpty, { t, onGoProjects })

      const projectJobs = Array.isArray(jobs)
        ? jobs.filter((j) => j.projectId === activeProject.id && j.type === 'assets')
        : []
      const activeAssetIds = new Set()
      for (const job of projectJobs) {
        if (job.status !== 'running') continue
        if (job.meta?.assetId) activeAssetIds.add(job.meta.assetId)
        if (job.meta?.currentAssetId) activeAssetIds.add(job.meta.currentAssetId)
      }

      const toggleExtractCat = (cat) => {
        setExtractCats((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]))
      }

      const runExtractAssets = () => {
        if (submittingExtract) return
        if (!textModelId) { setError(t('noModelsHint')); return }
        if (!scriptId && !storyboardId) { setError('请至少选择一篇剧本或一份镜头拆分。'); return }
        setSubmittingExtract(true)
        setError('')
        setNotice('')
        void callRpc(rpc, 'startExtractAssetsJob', {
          projectId: activeProject.id,
          modelId: textModelId,
          scriptId,
          storyboardId,
          skillId,
          categories: extractCats,
          extraRequirements: extraRequirements.trim(),
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setNotice(t('extractAssetsSubmittedNotice'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setSubmittingExtract(false))
      }

      const openEditModal = (asset = null) => {
        setEdName(asset?.name || '')
        setEdCat(asset?.category || 'character')
        setEdAspect(asset?.aspectRatio || (asset?.category === 'scene' ? (activeProject.aspectRatio || '16:9') : '1:1'))
        setEdDesc(asset?.description || '')
        setEdPrompt(asset?.prompt || '')
        setEdNeg(asset?.negativePrompt || '')
        setEditModal({ open: true, asset })
      }

      const submitAssetModal = (event) => {
        event.preventDefault()
        if (!edName.trim()) return
        void callRpc(rpc, 'saveAsset', {
          projectId: activeProject.id,
          asset: {
            ...(editModal.asset?.id ? { id: editModal.asset.id } : {}),
            name: edName.trim(),
            category: edCat,
            aspectRatio: edAspect,
            description: edDesc.trim(),
            prompt: edPrompt.trim(),
            negativePrompt: edNeg.trim(),
            scriptId,
            storyboardId,
          },
        }).then((res) => {
          setAssets(res.items || [])
          setEditModal({ open: false, asset: null })
          onCountsChanged()
        }).catch((err) => setError(formatErrorMessage(t, err)))
      }

      const generateSingle = (asset) => {
        if (!imageModelId) { setError('请先选择生图模型。'); return }
        if (submittingIds[asset.id] || activeAssetIds.has(asset.id)) return
        setSubmittingIds((prev) => ({ ...prev, [asset.id]: true }))
        setError('')
        setNotice('')
        const refPath = refSelection[asset.id] || ''
        const refDataUrl = refUploads[asset.id] || ''
        void callRpc(rpc, 'startGenerateAssetImageJob', {
          projectId: activeProject.id,
          assetId: asset.id,
          modelId: imageModelId,
          prompt: asset.prompt,
          negativePrompt: asset.negativePrompt,
          size,
          quality,
          aspectRatio: asset.aspectRatio,
          referenceAssetPaths: refPath ? [refPath] : [],
          referenceDataUrls: refDataUrl ? [refDataUrl] : [],
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setNotice(t('genImageSubmittedNotice'))
          })
          .catch((err) => setError(`${asset.name}：${formatErrorMessage(t, err)}`))
          .finally(() => setSubmittingIds((prev) => ({ ...prev, [asset.id]: false })))
      }

      const runBatchGenerate = () => {
        if (submittingBatch) return
        if (!imageModelId) { setError('请先选择生图模型。'); return }
        const pending = filteredAssets.filter((a) => (!a.images || a.images.length === 0) && a.prompt)
        if (pending.length === 0) { setNotice('当前筛选下没有待出图的资产项。'); return }
        setSubmittingBatch(true)
        setError('')
        setNotice('')
        const refSelectionsPayload = {}
        const refDataUrlsPayload = {}
        for (const a of pending) {
          if (refSelection[a.id]) refSelectionsPayload[a.id] = refSelection[a.id]
          if (refUploads[a.id]) refDataUrlsPayload[a.id] = refUploads[a.id]
        }
        void callRpc(rpc, 'startBatchGenerateAssetsJob', {
          projectId: activeProject.id,
          modelId: imageModelId,
          assetIds: pending.map((a) => a.id),
          size,
          quality,
          refSelections: refSelectionsPayload,
          refDataUrls: refDataUrlsPayload,
        })
          .then((job) => {
            if (typeof onJobStarted === 'function') onJobStarted(job)
            setNotice(t('batchGenSubmittedNotice'))
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
          .finally(() => setSubmittingBatch(false))
      }

      const deleteAssetItem = (asset) => {
        void callRpc(rpc, 'deleteAsset', { projectId: activeProject.id, assetId: asset.id, deleteFiles: true })
          .then(() => {
            setAssets((prev) => prev.filter((a) => a.id !== asset.id))
            onCountsChanged()
          })
          .catch((err) => setError(formatErrorMessage(t, err)))
      }

      const filteredAssets = filterCat === 'all' ? assets : assets.filter((a) => a.category === filterCat)
      const generatedRefOptions = [
        { value: '', label: t('noReference') },
        ...assets
          .filter((a) => Array.isArray(a.images) && a.images.length > 0)
          .map((a) => ({ value: a.images[0].filePath, label: `${a.name} (${categoryLabel(t, a.category)})` })),
      ]

      const allCatTabs = [
        { id: 'all', label: `${t('catAll')} (${assets.length})` },
        { id: 'character', label: `${t('catCharacter')} (${assets.filter((a) => a.category === 'character').length})` },
        { id: 'turnaround', label: `${t('catTurnaround')} (${assets.filter((a) => a.category === 'turnaround').length})` },
        { id: 'prop', label: `${t('catProp')} (${assets.filter((a) => a.category === 'prop').length})` },
        { id: 'scene', label: `${t('catScene')} (${assets.filter((a) => a.category === 'scene').length})` },
        { id: 'storyboard', label: `${t('catStoryboard')} (${assets.filter((a) => a.category === 'storyboard').length})` },
        { id: 'other', label: `${t('catOther')} (${assets.filter((a) => a.category === 'other').length})` },
      ]

      return h('div', { className: `${CN}__stack` },
        h('div', { className: `${CN}__sectionHeader` },
          h('div', null,
            h('h2', { className: `${CN}__sectionTitle` }, t('assetsTitle')),
            h('p', { className: `${CN}__sectionDesc` }, t('assetsDesc')),
          ),
          h('button', { type: 'button', className: `${CN}__button`, onClick: () => openEditModal(null) }, `+ ${t('addAssetManual')}`),
        ),
        // Extraction & Image Gen Settings Panel
        h('div', { className: `${CN}__panel` },
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('chooseScript')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: scriptId,
                options: [{ value: '', label: '— 不指定剧本 —' }, ...scripts.map((s) => ({ value: s.id, label: s.title }))],
                ariaLabel: t('chooseScript'),
                onChange: setScriptId,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, '选择镜头拆分'),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: storyboardId,
                options: [{ value: '', label: '— 不指定分镜 —' }, ...storyboards.map((s) => ({ value: s.id, label: s.title }))],
                ariaLabel: '选择镜头拆分',
                onChange: setStoryboardId,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, '资产提取文本模型'),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: textModelId,
                options: modelOptionsFor(models, ['text', 'multimodal']),
                ariaLabel: '资产提取文本模型',
                onChange: setTextModelId,
              }),
            ),
          ),
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('assetCategoriesPick')),
              h('div', { className: `${CN}__chips` }, ['character', 'turnaround', 'prop', 'scene', 'storyboard', 'other'].map((cat) =>
                h('label', { key: cat, className: `${CN}__checkboxChip ${extractCats.includes(cat) ? 'is-checked' : ''}` },
                  h('input', { type: 'checkbox', checked: extractCats.includes(cat), onChange: () => toggleExtractCat(cat) }),
                  h('span', null, categoryLabel(t, cat))))),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('chooseSkill')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: skillId,
                options: [{ value: '', label: '自动跟随剧本风格' }, ...skills.map((s) => ({ value: s.id, label: s.name }))],
                ariaLabel: t('chooseSkill'),
                onChange: setSkillId,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, '补充视觉 / 提取要求（可选）'),
              h('input', { type: 'text', value: extraRequirements, placeholder: '例如：每位主角均生成三视图、道具采用电影级写实质感…', onChange: (e) => setExtraRequirements(e.target.value) }),
            ),
          ),
          h('div', { className: `${CN}__divider` }),
          h('div', { className: `${CN}__formGrid3` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('imageModelLabel')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: imageModelId,
                options: modelOptionsFor(models, ['image', 'multimodal']),
                ariaLabel: t('imageModelLabel'),
                onChange: setImageModelId,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('imageSizeLabel')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: size,
                options: [
                  { value: 'auto', label: '自动（跟随资产画幅）' },
                  { value: '1024x1024', label: '1024x1024 (1:1)' },
                  { value: '1536x1024', label: '1536x1024 (横屏 / 三视图)' },
                  { value: '1024x1536', label: '1024x1536 (竖屏人设)' },
                ],
                ariaLabel: t('imageSizeLabel'),
                onChange: setSize,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('imageQualityLabel')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: quality,
                options: [
                  { value: 'auto', label: 'Auto' },
                  { value: 'high', label: 'High' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'low', label: 'Low' },
                ],
                ariaLabel: t('imageQualityLabel'),
                onChange: setQuality,
              }),
            ),
          ),
          error && h('p', { className: `${CN}__error`, role: 'alert' }, error),
          notice && h('p', { className: `${CN}__success`, role: 'status' }, notice),
          h('div', { className: `${CN}__rowActions` },
            h('button', {
              type: 'button',
              className: `${CN}__button ${CN}__buttonPrimary`,
              disabled: submittingExtract || models.length === 0,
              onClick: runExtractAssets,
            }, submittingExtract ? t('submittingTask') : t('extractAssetsBtn')),
            h('button', {
              type: 'button',
              className: `${CN}__button`,
              disabled: submittingBatch || assets.length === 0 || !imageModelId,
              onClick: runBatchGenerate,
            }, submittingBatch ? t('submittingTask') : t('batchGenerate')),
          ),
        ),
        h(BackgroundJobsPanel, {
          t,
          title: t('assetsJobsTitle'),
          jobs: projectJobs,
          nowTs,
          onCancelJob,
          onDismissJob,
          onClearFinished: typeof onClearFinishedJobs === 'function' ? () => onClearFinishedJobs(activeProject.id, 'assets') : undefined,
        }),
        // Category Filter Bar
        h('div', { className: `${CN}__filterTabs` }, allCatTabs.map((tab) =>
          h('button', {
            key: tab.id,
            type: 'button',
            className: `${CN}__filterTab ${filterCat === tab.id ? 'is-active' : ''}`,
            onClick: () => setFilterCat(tab.id),
          }, tab.label))),
        // Asset Gallery
        filteredAssets.length === 0
          ? h('div', { className: `${CN}__emptyCompact` }, h('p', null, t('assetsEmpty')))
          : h('div', { className: `${CN}__assetGrid` }, filteredAssets.map((asset) => {
              const latestImg = Array.isArray(asset.images) && asset.images.length > 0 ? asset.images[0] : null
              const isGen = Boolean(submittingIds[asset.id]) || activeAssetIds.has(asset.id)
              return h('div', { key: asset.id, className: `${CN}__assetCard` },
                h('div', { className: `${CN}__assetMedia` },
                  latestImg
                    ? h(AssetThumb, {
                        rpc,
                        projectId: activeProject.id,
                        filePath: latestImg.filePath,
                        alt: asset.name,
                        cachedSrc: imageCache[latestImg.filePath],
                        onCache: cacheImage,
                        onZoom: (src, alt) => setLightbox({ open: true, src, alt }),
                      })
                    : h('div', { className: `${CN}__assetThumbPlaceholder` }, isGen ? t('jobRunningBg') : '待生成图片'),
                ),
                h('div', { className: `${CN}__assetBody` },
                  h('div', { className: `${CN}__cardTitleRow` },
                    h('strong', { className: `${CN}__cardTitle` }, asset.name),
                    h('span', { className: `${CN}__badge ${CN}__badgeActive` }, categoryLabel(t, asset.category)),
                    asset.aspectRatio && h('span', { className: `${CN}__badge` }, asset.aspectRatio),
                  ),
                  asset.description && h('p', { className: `${CN}__cardDesc` }, asset.description),
                  asset.prompt && h('p', { className: `${CN}__promptPreview`, title: asset.prompt }, asset.prompt),
                  h('div', { className: `${CN}__field` },
                    h('label', { className: `${CN}__miniLabel` }, t('referenceImageLabel')),
                    h('div', { className: `${CN}__refRow` },
                      h(NativeSelect, {
                        className: `${CN}__refSelect`,
                        value: refSelection[asset.id] || '',
                        options: generatedRefOptions,
                        ariaLabel: t('referenceImageLabel'),
                        onChange: (val) => setRefSelection((prev) => ({ ...prev, [asset.id]: val })),
                      }),
                      h('label', { className: `${CN}__button ${CN}__buttonSm ${CN}__fileBtn` },
                        refUploads[asset.id] ? '已传参考' : t('uploadRefImage'),
                        h('input', {
                          type: 'file',
                          accept: 'image/*',
                          onChange: (e) => {
                            const f = e.target.files?.[0]
                            if (!f) return
                            void readFileAsDataUrl(f).then((url) => setRefUploads((prev) => ({ ...prev, [asset.id]: url })))
                          },
                        }),
                      ),
                    ),
                  ),
                  latestImg?.filePath && h('p', { className: `${CN}__miniPath`, title: latestImg.filePath }, latestImg.filePath),
                  h('div', { className: `${CN}__cardActions` },
                    h('button', {
                      type: 'button',
                      className: `${CN}__button ${CN}__buttonSm ${CN}__buttonPrimary`,
                      disabled: isGen || !imageModelId,
                      onClick: () => generateSingle(asset),
                    }, isGen ? t('jobRunningBg') : (latestImg ? t('regenerateOne') : t('generateOne'))),
                    h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm`, onClick: () => openEditModal(asset) }, t('edit')),
                    h('button', { type: 'button', className: `${CN}__button ${CN}__buttonSm ${CN}__buttonDangerGhost`, onClick: () => deleteAssetItem(asset) }, t('delete')),
                  ),
                ),
              )
            })),
        // Edit / Manual Add Asset Modal
        h(DialogModal, {
          open: editModal.open,
          title: editModal.asset ? `${t('edit')}：${editModal.asset.name}` : t('addAssetManual'),
          closeLabel: t('close'),
          onClose: () => setEditModal({ open: false, asset: null }),
          footer: [
            h('button', { key: 'c', type: 'button', className: `${CN}__button`, onClick: () => setEditModal({ open: false, asset: null }) }, t('cancel')),
            h('button', { key: 's', type: 'submit', form: editFormId, className: `${CN}__button ${CN}__buttonPrimary` }, t('save')),
          ],
        },
        h('form', { id: editFormId, className: `${CN}__fields`, onSubmit: submitAssetModal },
          h('div', { className: `${CN}__field` },
            h('label', null, `${t('assetName')} *`),
            h('input', { type: 'text', value: edName, required: true, onChange: (e) => setEdName(e.target.value) }),
          ),
          h('div', { className: `${CN}__formGrid2` },
            h('div', { className: `${CN}__field` },
              h('label', null, t('assetCategory')),
              h(NativeSelect, {
                className: `${CN}__fullSelect`,
                value: edCat,
                options: [
                  { value: 'character', label: t('catCharacter') },
                  { value: 'turnaround', label: t('catTurnaround') },
                  { value: 'prop', label: t('catProp') },
                  { value: 'scene', label: t('catScene') },
                  { value: 'storyboard', label: t('catStoryboard') },
                  { value: 'other', label: t('catOther') },
                ],
                ariaLabel: t('assetCategory'),
                onChange: setEdCat,
              }),
            ),
            h('div', { className: `${CN}__field` },
              h('label', null, t('assetAspect')),
              h(NativeSelect, { className: `${CN}__fullSelect`, value: edAspect, options: ASPECT_OPTIONS, ariaLabel: t('assetAspect'), onChange: setEdAspect }),
            ),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('assetDescLabel')),
            h('textarea', { rows: 2, value: edDesc, onChange: (e) => setEdDesc(e.target.value) }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('assetPromptLabel')),
            h('textarea', { rows: 4, value: edPrompt, onChange: (e) => setEdPrompt(e.target.value) }),
          ),
          h('div', { className: `${CN}__field` },
            h('label', null, t('assetNegPromptLabel')),
            h('input', { type: 'text', value: edNeg, onChange: (e) => setEdNeg(e.target.value) }),
          ),
        )),
        // Image Lightbox
        lightbox.open && h('div', {
          className: `${CN}__lightbox`,
          role: 'dialog',
          'aria-label': lightbox.alt,
          onClick: () => setLightbox({ open: false, src: '', alt: '' }),
        },
        h('img', { src: lightbox.src, alt: lightbox.alt, className: `${CN}__lightboxImg`, onClick: (e) => e.stopPropagation() }),
        h('button', {
          type: 'button',
          className: `${CN}__lightboxClose`,
          'aria-label': t('close'),
          onClick: () => setLightbox({ open: false, src: '', alt: '' }),
        }, h(CloseIcon))),
      )
    }

    // =========================================================================
    // MAIN PAGE SHELL
    // =========================================================================
    function MediaWorkbenchPage({ t, form, credentials, rpc }) {
      const subscribe = React.useCallback((listener) => form.subscribe(listener), [form])
      const getSnapshot = React.useCallback(() => form.getSnapshot(), [form])
      const snapshot = React.useSyncExternalStore(subscribe, getSnapshot)

      const models = Array.isArray(snapshot.value?.models) ? snapshot.value.models : []
      const [activeTab, setActiveTab] = React.useState('projects')
      const [projectsState, setProjectsState] = React.useState({
        loading: true,
        projects: [],
        defaultBreakdownDir: '~/dsh-media-workspace/breakdowns',
        error: '',
      })
      const [selectedProjectId, setSelectedProjectId] = React.useState(snapshot.value?.selectedProjectId || '')
      const [preselectedSkillId, setPreselectedSkillId] = React.useState('')
      const [preselectedScriptId, setPreselectedScriptId] = React.useState('')
      const [preselectedAssetRefs, setPreselectedAssetRefs] = React.useState({ scriptId: '', storyboardId: '' })
      const [jobs, setJobs] = React.useState([])
      const [jobRevisions, setJobRevisions] = React.useState({ breakdown: 0, style: 0, script: 0, storyboard: 0, assets: 0 })
      const [nowTs, setNowTs] = React.useState(() => Date.now())
      const prevJobStateRef = React.useRef(new Map())
      const activeProjectIdRef = React.useRef('')

      const loadProjects = React.useCallback((selectIdAfter) => {
        if (!rpc) {
          setProjectsState((prev) => ({ ...prev, loading: false, error: t('rpcUnavailable') }))
          return
        }
        void callRpc(rpc, 'listProjects', {})
          .then((res) => {
            const list = res.projects || []
            setProjectsState({
              loading: false,
              projects: list,
              defaultBreakdownDir: res.defaultBreakdownDir || '~/dsh-media-workspace/breakdowns',
              error: '',
            })
            setSelectedProjectId((prev) => {
              const target = selectIdAfter !== undefined ? selectIdAfter : (prev || snapshot.value?.selectedProjectId || '')
              if (target && list.some((p) => p.id === target)) return target
              return list[0]?.id || ''
            })
          })
          .catch((err) => {
            setProjectsState((prev) => ({ ...prev, loading: false, error: formatErrorMessage(t, err) }))
          })
      }, [rpc, snapshot.value?.selectedProjectId, t])

      const refreshJobs = React.useCallback(() => {
        if (!rpc) return
        void callRpc(rpc, 'listJobs', {})
          .then((res) => {
            const list = Array.isArray(res?.jobs) ? res.jobs : []
            const prevMap = prevJobStateRef.current
            const changedTypes = new Set()
            for (const job of list) {
              const jobType = job.type || 'breakdown'
              const prev = prevMap.get(job.id)
              const completedCount = Number(job.meta?.completedCount) || 0
              if (prev?.status === 'running' && job.status === 'completed') {
                changedTypes.add(jobType)
              } else if (jobType === 'assets' && prev && completedCount > (prev.completedCount || 0)) {
                changedTypes.add('assets')
              }
            }
            const nextMap = new Map()
            for (const job of list) {
              nextMap.set(job.id, { status: job.status, completedCount: Number(job.meta?.completedCount) || 0 })
            }
            prevJobStateRef.current = nextMap
            setJobs(list)
            setNowTs(Date.now())
            if (changedTypes.size > 0) {
              setJobRevisions((prev) => {
                const next = { ...prev }
                for (const tp of changedTypes) next[tp] = (next[tp] || 0) + 1
                return next
              })
              loadProjects(activeProjectIdRef.current || undefined)
            }
          })
          .catch(() => {})
      }, [rpc, loadProjects])

      React.useEffect(() => {
        loadProjects()
        refreshJobs()
      }, [loadProjects, refreshJobs])

      const runningJobs = jobs.filter((j) => j.status === 'running')
      const runningCount = runningJobs.length

      React.useEffect(() => {
        if (runningCount === 0) return undefined
        const pollTimer = setInterval(() => { refreshJobs() }, 2000)
        const tickTimer = setInterval(() => { setNowTs(Date.now()) }, 1000)
        return () => {
          clearInterval(pollTimer)
          clearInterval(tickTimer)
        }
      }, [runningCount, refreshJobs])

      const handleJobStarted = React.useCallback((job) => {
        if (!job?.id) return
        prevJobStateRef.current.set(job.id, { status: job.status, completedCount: Number(job.meta?.completedCount) || 0 })
        setJobs((prev) => [job, ...prev.filter((item) => item.id !== job.id)])
        setNowTs(Date.now())
      }, [])

      const handleCancelJob = React.useCallback((jobId) => {
        if (!rpc || !jobId) return
        void callRpc(rpc, 'cancelJob', { jobId })
          .then((updated) => {
            if (!updated?.id) return
            prevJobStateRef.current.set(updated.id, { status: updated.status, completedCount: Number(updated.meta?.completedCount) || 0 })
            setJobs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
          })
          .catch(() => {})
      }, [rpc])

      const handleDismissJob = React.useCallback((jobId) => {
        if (!rpc || !jobId) return
        void callRpc(rpc, 'dismissJob', { jobId })
          .then(() => {
            prevJobStateRef.current.delete(jobId)
            setJobs((prev) => prev.filter((item) => item.id !== jobId))
          })
          .catch(() => {})
      }, [rpc])

      const handleClearFinishedJobs = React.useCallback((projectId, type = '') => {
        if (!rpc) return
        void callRpc(rpc, 'dismissJob', { projectId: projectId || '', type: type || '' })
          .then(() => {
            setJobs((prev) => prev.filter((item) => {
              if (item.status === 'running') return true
              const sameProject = !projectId || item.projectId === projectId
              const sameType = !type || (item.type || 'breakdown') === type
              return !(sameProject && sameType)
            }))
          })
          .catch(() => {})
      }, [rpc])

      const selectProject = (id) => {
        setSelectedProjectId(id)
        if (snapshot.status === 'ready' && snapshot.writable) {
          void form.set('selectedProjectId', id).catch(() => {})
        }
      }

      const activeProject = projectsState.projects.find((p) => p.id === selectedProjectId) || projectsState.projects[0] || null
      activeProjectIdRef.current = activeProject?.id || ''

      const runningCountByType = {}
      for (const job of runningJobs) {
        const tp = job.type || 'breakdown'
        runningCountByType[tp] = (runningCountByType[tp] || 0) + 1
      }
      const distinctRunningTypes = Object.keys(runningCountByType)
      const runningPillTargetTab = distinctRunningTypes.length === 1
        ? distinctRunningTypes[0]
        : ((runningJobs[0]?.type) || 'breakdown')
      const runningPillLabel = (() => {
        if (distinctRunningTypes.length === 1) {
          const only = distinctRunningTypes[0]
          if (only === 'breakdown') return `${t('breakdownRunningBadge')} (${runningCount})`
          if (only === 'style') return `${t('styleRunningBadge')} (${runningCount})`
          if (only === 'script') return `${t('scriptRunningBadge')} (${runningCount})`
          if (only === 'storyboard') return `${t('storyboardRunningBadge')} (${runningCount})`
          if (only === 'assets') return `${t('assetsRunningBadge')} (${runningCount})`
        }
        return `${t('bgTasksRunningBadge')} (${runningCount})`
      })()

      const tabs = [
        { id: 'models', label: t('tabModels') },
        { id: 'projects', label: t('tabProjects') },
        { id: 'breakdown', label: t('tabBreakdown') },
        { id: 'style', label: t('tabStyle') },
        { id: 'script', label: t('tabScript') },
        { id: 'storyboard', label: t('tabStoryboard') },
        { id: 'assets', label: t('tabAssets') },
      ]

      const projectOptions = projectsState.projects.map((p) => ({ value: p.id, label: p.name }))

      return h('section', { className: `${CN}__page`, 'aria-label': t('title') },
        h('style', null, CSS),
        h('div', { className: `${CN}__content` },
          h('header', { className: `${CN}__header` },
            h('div', { className: `${CN}__heading` },
              h('h1', null, t('title')),
              h('p', { className: `${CN}__subtitle` }, t('subtitle')),
            ),
            h('div', { className: `${CN}__headerTools` },
              runningCount > 0 && h('button', {
                type: 'button',
                className: `${CN}__jobPill`,
                onClick: () => setActiveTab(runningPillTargetTab),
              },
                h('span', { className: `${CN}__pulseDot`, 'aria-hidden': true }),
                h('span', null, runningPillLabel),
              ),
              projectsState.projects.length > 0 && h(NativeSelect, {
                className: `${CN}__projectSelect`,
                value: activeProject?.id || '',
                options: projectOptions,
                ariaLabel: t('projectSelect'),
                onChange: selectProject,
              }),
              h('span', { className: `${CN}__badge ${models.length > 0 ? `${CN}__badgeDone` : ''}` },
                `模型：${models.length}`),
            ),
          ),
          h('nav', { className: `${CN}__tabs`, role: 'tablist', 'aria-label': t('title') }, tabs.map((tab) =>
            h('button', {
              key: tab.id,
              type: 'button',
              role: 'tab',
              'aria-selected': activeTab === tab.id,
              className: `${CN}__tab ${activeTab === tab.id ? 'is-active' : ''}`,
              onClick: () => setActiveTab(tab.id),
            },
            tab.label,
            runningCountByType[tab.id] > 0 && h('span', { className: `${CN}__pulseDot`, 'aria-hidden': true })))),
          snapshot.status === 'loading' && h('p', { className: `${CN}__status`, role: 'status' }, t('loadingConfig')),
          snapshot.status === 'unavailable' && h('p', { className: `${CN}__error`, role: 'alert' }, t('configUnavailable')),
          snapshot.status === 'ready' && !snapshot.writable && h('p', { className: `${CN}__warning`, role: 'note' }, t('configReadonly')),
          projectsState.error && h('p', { className: `${CN}__error`, role: 'alert' }, projectsState.error),
          h('div', { className: `${CN}__body` },
            activeTab === 'models' && h(ModelsTab, { t, form, snapshot, credentials, rpc }),
            activeTab === 'projects' && h(ProjectsTab, {
              t, rpc, models,
              projects: projectsState.projects,
              activeProject,
              defaultBreakdownDir: projectsState.defaultBreakdownDir,
              onReloadProjects: (nextId) => loadProjects(nextId),
              onSelectProject: selectProject,
              onJumpTab: (tabId) => setActiveTab(tabId),
            }),
            activeTab === 'breakdown' && h(BreakdownTab, {
              t, rpc, models, activeProject,
              breakdownJobs: jobs,
              breakdownRevision: jobRevisions.breakdown,
              nowTs,
              onJobStarted: handleJobStarted,
              onCancelJob: handleCancelJob,
              onDismissJob: handleDismissJob,
              onClearFinishedJobs: handleClearFinishedJobs,
              onGoProjects: () => setActiveTab('projects'),
              onGoModels: () => setActiveTab('models'),
              onNextToStyle: () => setActiveTab('style'),
              onCountsChanged: () => loadProjects(activeProject?.id),
            }),
            activeTab === 'style' && h(StyleSkillTab, {
              t, rpc, models, activeProject,
              jobs,
              styleRevision: jobRevisions.style,
              breakdownRevision: jobRevisions.breakdown,
              nowTs,
              onJobStarted: handleJobStarted,
              onCancelJob: handleCancelJob,
              onDismissJob: handleDismissJob,
              onClearFinishedJobs: handleClearFinishedJobs,
              onGoProjects: () => setActiveTab('projects'),
              onUseSkillForScript: (skId) => { setPreselectedSkillId(skId); setActiveTab('script') },
              onCountsChanged: () => loadProjects(activeProject?.id),
            }),
            activeTab === 'script' && h(ScriptTab, {
              t, rpc, models, activeProject,
              preselectedSkillId,
              jobs,
              scriptRevision: jobRevisions.script,
              styleRevision: jobRevisions.style,
              nowTs,
              onJobStarted: handleJobStarted,
              onCancelJob: handleCancelJob,
              onDismissJob: handleDismissJob,
              onClearFinishedJobs: handleClearFinishedJobs,
              onGoProjects: () => setActiveTab('projects'),
              onSendToStoryboard: (scId) => { setPreselectedScriptId(scId); setActiveTab('storyboard') },
              onCountsChanged: () => loadProjects(activeProject?.id),
            }),
            activeTab === 'storyboard' && h(StoryboardTab, {
              t, rpc, models, activeProject,
              preselectedScriptId,
              jobs,
              storyboardRevision: jobRevisions.storyboard,
              scriptRevision: jobRevisions.script,
              nowTs,
              onJobStarted: handleJobStarted,
              onCancelJob: handleCancelJob,
              onDismissJob: handleDismissJob,
              onClearFinishedJobs: handleClearFinishedJobs,
              onGoProjects: () => setActiveTab('projects'),
              onSendToAssets: (refs) => { setPreselectedAssetRefs(refs); setActiveTab('assets') },
              onCountsChanged: () => loadProjects(activeProject?.id),
            }),
            activeTab === 'assets' && h(AssetsTab, {
              t, rpc, models, activeProject,
              preselectedRefs: preselectedAssetRefs,
              jobs,
              assetsRevision: jobRevisions.assets,
              scriptRevision: jobRevisions.script,
              storyboardRevision: jobRevisions.storyboard,
              nowTs,
              onJobStarted: handleJobStarted,
              onCancelJob: handleCancelJob,
              onDismissJob: handleDismissJob,
              onClearFinishedJobs: handleClearFinishedJobs,
              onGoProjects: () => setActiveTab('projects'),
              onCountsChanged: () => loadProjects(activeProject?.id),
            }),
          ),
        ),
      )
    }

    const CSS = `
.${CN}__page{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.5}
.${CN}__content{box-sizing:border-box;width:100%;max-width:1360px;flex:1;min-height:0;margin:0 auto;padding:20px clamp(20px,3vw,36px) 16px;display:flex;flex-direction:column;gap:12px}
.${CN}__header{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.${CN}__heading h1{margin:0;font-size:22px;line-height:30px;font-weight:600;letter-spacing:-.3px}
.${CN}__subtitle{margin:2px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px}
.${CN}__headerTools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.${CN}__projectSelect{min-width:170px;max-width:260px}
.${CN}__tabs{flex:none;display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;border-bottom:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3))}
.${CN}__tab{flex:none;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:0.5px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .15s ease,color .15s ease,border-color .15s ease}
.${CN}__tab:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.${CN}__tab.is-active{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-business-primary)}
.${CN}__body{flex:1;min-height:0;overflow-y:auto;padding-right:2px}
.${CN}__stack{display:flex;flex-direction:column;gap:14px;padding-bottom:24px}
.${CN}__sectionHeader{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px 16px}
.${CN}__sectionTitle{margin:0;font-size:16px;line-height:24px;font-weight:600}
.${CN}__sectionDesc{margin:2px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px}
.${CN}__panel{display:flex;flex-direction:column;gap:12px;padding:14px 16px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.${CN}__panelTitle{margin:0;font-size:14px;font-weight:600}
.${CN}__divider{height:1px;background:var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));margin:2px 0}
.${CN}__cardGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px}
.${CN}__card{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.${CN}__card.is-selected{border-color:var(--dsw-alias-state-business-primary)}
.${CN}__cardTop{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.${CN}__cardTitleRow{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.${CN}__cardTitle{font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.${CN}__cardDesc{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.${CN}__cardActions{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.${CN}__kvList{display:flex;flex-direction:column;gap:4px}
.${CN}__kv{display:flex;align-items:baseline;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary);min-width:0}
.${CN}__kv code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);padding:1px 6px;border-radius:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.${CN}__pipelineGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.${CN}__pipelineCard{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:12px 14px;border:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));border-radius:10px;background:var(--dsw-alias-bg-base);color:inherit;text-align:left;cursor:pointer;transition:border-color .15s ease,background-color .15s ease}
.${CN}__pipelineCard:hover{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.${CN}__pipelineStep{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.${CN}__pipelineLabel{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.${CN}__pipelineCount{font-size:12px;color:var(--dsw-alias-state-business-primary);font-weight:500}
.${CN}__formGrid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.${CN}__formGrid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.${CN}__fields{display:flex;flex-direction:column;gap:12px;min-width:0}
.${CN}__field{display:flex;flex-direction:column;gap:5px;min-width:0}
.${CN}__field label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.${CN}__field input[type="text"],.${CN}__field input[type="password"],.${CN}__field textarea{box-sizing:border-box;width:100%;padding:7px 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.${CN}__field input[type="text"],.${CN}__field input[type="password"]{height:34px}
.${CN}__field textarea{resize:vertical;min-height:60px;line-height:1.5}
.${CN}__selectTrigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:space-between;gap:8px;height:34px;max-width:100%;padding:0 10px 0 12px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}
.${CN}__selectTrigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.${CN}__selectTrigger:disabled{opacity:.5;cursor:not-allowed}
.${CN}__selectLabel{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.${CN}__selectMenu{max-height:300px;overflow-y:auto}
.${CN}__selectFallback{box-sizing:border-box;height:34px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.${CN}__fullSelect{width:100%}
.${CN}__chevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .15s ease}
.${CN}__chevron.is-open{transform:rotate(180deg)}
.${CN}__button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;white-space:nowrap;cursor:pointer}
.${CN}__button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.${CN}__buttonSm{height:28px;padding:0 10px;font-size:12px}
.${CN}__buttonPrimary{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}
.${CN}__buttonPrimary:hover:not(:disabled){opacity:.92;background:var(--dsw-alias-state-business-primary)}
.${CN}__buttonDanger{border-color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}
.${CN}__buttonDangerGhost{color:var(--dsw-alias-state-error-primary)}
.${CN}__button:disabled{opacity:.5;cursor:not-allowed}
.${CN}__fileBtn{position:relative;overflow:hidden}
.${CN}__fileBtn input[type="file"]{position:absolute;inset:0;opacity:0;cursor:pointer}
.${CN}__linkBtn{border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;padding:0}
.${CN}__dangerText{color:var(--dsw-alias-state-error-primary)}
.${CN}__iconButton{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.${CN}__badge{display:inline-flex;align-items:center;min-height:20px;padding:0 7px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:999px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.${CN}__badgeActive{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary)}
.${CN}__badgeDone{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.${CN}__badgeError{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.${CN}__jobPill{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-state-business-primary);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-business-primary);font:inherit;font-size:12px;font-weight:500;cursor:pointer}
.${CN}__jobPill:hover{background:var(--dsw-alias-interactive-bg-hover)}
.${CN}__pulseDot{width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-business-primary);flex:none;animation:${CN}-pulse 1.4s ease-in-out infinite}
@keyframes ${CN}-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.82)}}
.${CN}__jobList{display:flex;flex-direction:column;gap:8px}
.${CN}__jobRow{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));border-radius:10px;background:var(--dsw-alias-bg-base)}
.${CN}__jobRow.is-running{border-color:var(--dsw-alias-state-business-primary)}
.${CN}__jobMain{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
.${CN}__jobMeta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.${CN}__rowActions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.${CN}__rowBetween{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.${CN}__chips{display:flex;flex-wrap:wrap;gap:6px}
.${CN}__chip{height:26px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.${CN}__chip:hover{border-color:var(--dsw-alias-state-business-primary)}
.${CN}__chipStatic{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);font-size:11px;color:var(--dsw-alias-label-secondary)}
.${CN}__chipRemovable{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:999px;font-size:12px;background:var(--dsw-alias-bg-base)}
.${CN}__chipRemovable button{border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0 2px}
.${CN}__checkboxRow{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--dsw-alias-label-primary);cursor:pointer}
.${CN}__checkboxChip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);font-size:12px;cursor:pointer}
.${CN}__checkboxChip.is-checked{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary)}
.${CN}__checkList{max-height:140px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));border-radius:8px;background:var(--dsw-alias-bg-base)}
.${CN}__segmented{display:inline-flex;align-self:flex-start;padding:3px;border-radius:8px;background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l3);gap:4px}
.${CN}__segBtn{height:26px;padding:0 12px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.${CN}__segBtn.is-active{background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}
.${CN}__uploadRow{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.${CN}__uploadBox{position:relative;flex:1;min-width:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:18px;border:1px dashed var(--dsw-alias-border-l3);border-radius:10px;background:var(--dsw-alias-bg-base);cursor:pointer;text-align:center}
.${CN}__uploadBox input[type="file"],.${CN}__uploadBoxCompact input[type="file"]{position:absolute;inset:0;opacity:0;cursor:pointer}
.${CN}__uploadBoxCompact{position:relative;display:flex;align-items:center;justify-content:center;padding:12px;border:1px dashed var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.${CN}__videoPreview{width:240px;max-height:140px;border-radius:8px;background:#000}
.${CN}__progressWrap{display:flex;flex-direction:column;gap:6px}
.${CN}__progressBar{height:6px;border-radius:999px;background:var(--dsw-alias-bg-base);overflow:hidden}
.${CN}__progressFill{height:100%;background:var(--dsw-alias-state-business-primary);transition:width .2s ease}
.${CN}__split{display:grid;grid-template-columns:minmax(240px,300px) minmax(0,1fr);gap:12px;min-height:420px}
.${CN}__listPane,.${CN}__detailPane{display:flex;flex-direction:column;border:0.5px solid var(--dsw-alias-border-l3);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;min-height:0}
.${CN}__listHeader{padding:10px 14px;border-bottom:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.${CN}__listScroll{flex:1;max-height:640px;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}
.${CN}__listItem{padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));border-radius:9px;background:var(--dsw-alias-bg-base);cursor:pointer}
.${CN}__listItem.is-selected{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.${CN}__listItemTitle{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);margin-bottom:4px;overflow-wrap:anywhere}
.${CN}__listItemMeta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.${CN}__detailScroll{padding:16px 18px;max-height:680px;overflow-y:auto;display:flex;flex-direction:column;gap:12px}
.${CN}__detailHeader{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px;border-bottom:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));padding-bottom:10px}
.${CN}__detailTitle{margin:0 0 4px;font-size:16px;font-weight:600}
.${CN}__pathRow{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.${CN}__pathCode{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;padding:2px 6px;border-radius:5px;background:var(--dsw-alias-bg-base);word-break:break-all}
.${CN}__codeEditor{width:100%;box-sizing:border-box;padding:12px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;line-height:1.6}
.${CN}__reviseBar{display:flex;gap:8px;align-items:center}
.${CN}__reviseBar input{flex:1;height:32px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.${CN}__shotList{display:flex;flex-direction:column;gap:10px}
.${CN}__shotCard{display:flex;flex-direction:column;gap:8px;padding:12px;border:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));border-radius:10px;background:var(--dsw-alias-bg-base)}
.${CN}__shotTop{display:flex;justify-content:space-between;align-items:center;gap:8px}
.${CN}__shotNo{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:13px;color:var(--dsw-alias-state-business-primary)}
.${CN}__shotInput{width:100%;box-sizing:border-box;padding:6px 8px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.${CN}__shotMetaGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}
.${CN}__shotMetaGrid input{width:100%;box-sizing:border-box;height:28px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}
.${CN}__miniLabel{display:block;font-size:11px;color:var(--dsw-alias-label-tertiary);margin-bottom:2px}
.${CN}__filterTabs{display:flex;flex-wrap:wrap;gap:6px}
.${CN}__filterTab{height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.${CN}__filterTab.is-active{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}
.${CN}__assetGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}
.${CN}__assetCard{display:flex;flex-direction:column;border:0.5px solid var(--dsw-alias-border-l3);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.${CN}__assetMedia{width:100%;aspect-ratio:16/10;background:var(--dsw-alias-bg-base);border-bottom:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3));display:flex;align-items:center;justify-content:center;overflow:hidden}
.${CN}__assetThumbBtn{width:100%;height:100%;padding:0;border:0;background:transparent;cursor:zoom-in;display:flex;align-items:center;justify-content:center}
.${CN}__assetThumbImg{width:100%;height:100%;object-fit:contain;display:block}
.${CN}__assetThumbPlaceholder{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.${CN}__assetBody{padding:12px 14px;display:flex;flex-direction:column;gap:8px;flex:1}
.${CN}__promptPreview{margin:0;padding:6px 8px;border-radius:6px;background:var(--dsw-alias-bg-base);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.${CN}__refRow{display:flex;gap:6px;align-items:center}
.${CN}__refSelect{flex:1;min-width:0}
.${CN}__miniPath{margin:0;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:10px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.${CN}__lightbox{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(0,0,0,.78);padding:24px}
.${CN}__lightboxImg{max-width:92vw;max-height:90vh;object-fit:contain;border-radius:8px}
.${CN}__lightboxClose{position:absolute;top:16px;right:16px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.${CN}__status{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px}
.${CN}__hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px}
.${CN}__muted{color:var(--dsw-alias-label-tertiary);font-size:13px}
.${CN}__error{margin:0;padding:8px 12px;border-left:2px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);font-size:13px}
.${CN}__warning{margin:0;padding:8px 12px;border-left:2px solid var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary);font-size:12px}
.${CN}__warningRow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:0.5px solid var(--dsw-alias-state-warn-primary);border-radius:10px;color:var(--dsw-alias-state-warn-primary);font-size:13px}
.${CN}__success{margin:0;color:var(--dsw-alias-state-success-primary);font-size:12px;font-weight:500}
.${CN}__inlineConfirm{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:8px;border:0.5px solid var(--dsw-alias-state-error-primary);background:var(--dsw-alias-bg-base);font-size:12px}
.${CN}__empty{display:flex;flex-direction:column;align-items:center;padding:44px 24px;border:1px dashed var(--dsw-alias-border-l3);border-radius:14px;text-align:center}
.${CN}__emptyIcon{color:var(--dsw-alias-state-business-primary);margin-bottom:10px}
.${CN}__empty h2{margin:0;font-size:16px}
.${CN}__empty p{margin:6px 0 16px;color:var(--dsw-alias-label-secondary);font-size:13px;max-width:460px}
.${CN}__emptyCompact{padding:28px 16px;border:0.5px dashed var(--dsw-alias-border-l3);border-radius:12px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px}
.${CN}__tableWrap{overflow-x:auto;margin:8px 0}
.${CN}__mdTable{width:100%;border-collapse:collapse;font-size:12px}
.${CN}__mdTable th,.${CN}__mdTable td{padding:6px 8px;border:0.5px solid var(--dsw-alias-border-l3);text-align:left;vertical-align:top}
.${CN}__mdTable th{background:var(--dsw-alias-bg-base);font-weight:600}
.${CN}__markdown h1,.${CN}__markdown h2,.${CN}__markdown h3{margin:12px 0 6px;font-weight:600}
.${CN}__markdown p{margin:0 0 8px}
.${CN}__markdown ul,.${CN}__markdown ol{margin:0 0 8px;padding-left:20px}
.${CN}__markdown pre{padding:10px;border-radius:8px;background:var(--dsw-alias-bg-base);overflow-x:auto;font-size:12px}
.${CN}__markdown code{padding:1px 4px;border-radius:4px;background:var(--dsw-alias-bg-base);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}
.${CN}__modalBackdrop{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.45)}
.${CN}__modalDialog{box-sizing:border-box;width:min(580px,100%);max-height:86vh;display:flex;flex-direction:column;border:0.5px solid var(--dsw-alias-border-l3);border-radius:14px;background:var(--dsw-alias-bg-base);overflow:hidden}
.${CN}__modalHeader{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3))}
.${CN}__modalTitle{margin:0;font-size:16px;font-weight:600}
.${CN}__modalBody{padding:16px 18px;overflow-y:auto}
.${CN}__modalFooter{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:0.5px solid var(--dsw-alias-border-l2,var(--dsw-alias-border-l3))}
@media(max-width:860px){.${CN}__split{grid-template-columns:1fr}}
`

    return {
      inject: [
        'slots', 'layout', 'locale', 'configForms', 'remote', 'remote.credentials', 'connection',
      ],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'media-workbench: dictionaries')
        const t = ctx.locale.bind(NS)
        const form = ctx.configForms.get(ENTRY_ID)
        const credentials = ctx.remote.credentials
        const rpc = ctx.connection?.rpc ?? null

        ctx.slots.inject('main', () => {
          const dispose = ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              form,
              credentials,
              rpc,
              onClose: () => { ctx.layout.selectPanel(null) },
            }),
          }, MediaWorkbenchPage)
          return () => {
            dispose()
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) {
              ctx.layout.selectPanel(null)
            }
          }
        })

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 25,
          locale: NS,
          label: () => t('title'),
        }, ClapperboardIcon))
      },
    }
  },
})
