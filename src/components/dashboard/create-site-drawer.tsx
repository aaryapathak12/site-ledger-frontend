"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createSiteSchema, CreateSiteInput } from "@/schemas/site.schema"
import { useCreateSite } from "@/hooks/api/site.hooks"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { X, Loader2, Database } from "lucide-react"

interface CreateSiteDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function toSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

export function CreateSiteDrawer({ open, onOpenChange }: CreateSiteDrawerProps) {
  const { mutate: createSite, isPending, error } = useCreateSite({
    onSuccess: () => {
      onOpenChange(false)
      reset()
    },
  })

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<CreateSiteInput>({
    resolver: zodResolver(createSiteSchema),
    defaultValues: { name: '', address: '' },
  })

  const name = watch('name') || ''

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/20" onClick={() => onOpenChange(false)} />

      {/* Drawer */}
      <div className="w-full max-w-md bg-background border-l border-border flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="px-8 pt-8 pb-6 border-b border-border flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-serif tracking-tight text-foreground">Create New Site</h2>
            <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/50 mt-1">
              Initialization Protocol 0.1
            </p>
          </div>
          <button onClick={() => onOpenChange(false)} className="text-muted-foreground/40 hover:text-foreground transition-colors mt-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <form id="create-site-form" onSubmit={handleSubmit((data) => createSite(data))} className="flex flex-col gap-6">
            {error && (
              <div className="bg-destructive/10 text-destructive text-[11px] font-bold p-3 tracking-wide">
                {typeof error === 'string' ? error : 'Failed to create site'}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Label className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground/60">
                Project Name
              </Label>
              <Input
                placeholder="e.g. Sai Residency Villa 1"
                className="h-12 bg-muted border-none rounded-none text-sm focus-visible:bg-card focus-visible:ring-primary/20"
                {...register('name')}
              />
              {errors.name && <p className="text-[10px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground/60">
                Site Address
              </Label>
              <Textarea
                placeholder="Plot 45, Sector 8, Tech-City North"
                className="bg-muted border-none rounded-none text-sm focus-visible:bg-card focus-visible:ring-primary/20 resize-none min-h-20"
                {...register('address')}
              />
              {errors.address && <p className="text-[10px] text-destructive">{errors.address.message}</p>}
            </div>
          </form>

          {/* Blueprint Preview */}
          {name && (
            <div className="mt-6 border border-border bg-muted/30 p-6 flex flex-col gap-4">
              <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/50">
                Blueprint Preview
              </p>
              <div>
                <p className="text-lg font-serif text-primary tracking-tight">{name}</p>
                <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40 mt-0.5">
                  Slug: {toSlug(name)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-border">
          <Button
            form="create-site-form"
            type="submit"
            disabled={isPending}
            className="w-full h-14 bg-primary text-black font-bold text-[11px] tracking-[0.2em] uppercase hover:bg-primary/90 rounded-none gap-2"
          >
            {isPending
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <><Database className="w-4 h-4" /> Commit Site to Ledger</>
            }
          </Button>
        </div>
      </div>
    </div>
  )
}
