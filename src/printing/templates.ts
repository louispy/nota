import { db } from '@/db'
import type { Settings, Template, TemplateKind } from '@/db/schema'

export async function getActiveTemplate(
  kind: TemplateKind,
  settings: Settings | undefined,
): Promise<Template | undefined> {
  const preferredId = kind === 'a4' ? settings?.defaultA4TemplateId : settings?.defaultReceiptTemplateId
  if (preferredId) {
    const t = await db.templates.get(preferredId)
    if (t) return t
  }
  const fallback = await db.templates.where('kind').equals(kind).toArray()
  return fallback.find((t) => t.isDefault) ?? fallback[0]
}
