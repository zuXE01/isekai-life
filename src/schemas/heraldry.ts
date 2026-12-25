import { z } from 'zod'

const colour=z.enum(['azure','vert','purpure','gules','sable','or','argent'])
export const CrestSchema=z.object({
  field:colour,spouseField:colour.optional(),
  division:z.enum(['plain','per_pale','per_fess','quarterly']),
  ordinary:z.literal('chief').optional(),bordure:colour.optional(),
  crown:z.boolean().optional(),label:z.number().int().positive().optional(),
  charges:z.array(z.object({id:z.string(),tincture:colour,place:z.number().int().min(0).max(5)})).max(6),
})
export type Crest=z.infer<typeof CrestSchema>
