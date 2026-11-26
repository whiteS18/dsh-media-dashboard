import { registerMediaRpc } from './rpc.js'

export { RPC_CHANNEL } from './rpc.js'

// Resolved from the DSH install anchor via peerDependencies at runtime;
// falls back to null in bare test environments without node_modules.
const Schema = await import('@deepseek-ai/schemastery').then((m) => m.default ?? m, () => null)

const markVolatile = (schema) => {
  if (!schema) return schema
  if (typeof schema.volatile === 'function') {
    try {
      return schema.volatile()
    } catch {
      return schema
    }
  }
  if (typeof schema.extra === 'function') return schema.extra('volatile', true)
  if (schema.meta) schema.meta.volatile = true
  return schema
}

const modelSchema = Schema
  ? Schema.object({
      id: Schema.string(),
      name: Schema.string().default(''),
      baseUrl: Schema.string(),
      modelName: Schema.string(),
      apiFormat: Schema.string().default('openai-chat'),
      role: Schema.string().default('multimodal'),
      hasApiKey: Schema.boolean().default(false),
    })
  : undefined

/**
 * Only non-secret model metadata and local directory preferences live in
 * ordinary plugin configuration. API keys stay strictly in DSH credential
 * storage (`DSH_MEDIA_MODEL_<ID>`).
 */
export const Config = Schema
  ? Schema.object({
      models: markVolatile(Schema.array(modelSchema).default([])),
      projectsRootDir: markVolatile(Schema.string().default('~/dsh-media-workspace')),
      defaultBreakdownDir: markVolatile(Schema.string().default('~/dsh-media-workspace/breakdowns')),
      skillsExportDir: markVolatile(Schema.string().default('~/.dsh/skills')),
      selectedProjectId: markVolatile(Schema.string().default('')),
    })
  : undefined

export function apply(ctx, config = {}) {
  ctx.inject(['settings'], (child) => {
    if (typeof child.settings?.configure !== 'function') return
    child.effect(
      () => child.settings.configure({ auto: false }, ctx.fiber),
      'media-workbench: custom workbench configuration',
    )
  })
  registerMediaRpc(ctx, config)
}
