"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { partnerInputSchema, PartnerInput, Partner } from "@/schemas/company.schema"
import { useUpdatePartner } from "@/hooks/api/company.hooks"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetClose } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { X, ArrowRight, Trash2, Loader2 } from "lucide-react"
import { RemovePartnerDialog } from "./remove-partner-dialog"

interface EditPartnerDrawerProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  partner: Partner
  totalPartners: number
}

export function EditPartnerDrawer({ isOpen, onOpenChange, partner, totalPartners }: EditPartnerDrawerProps) {
  const [showRemoveDialog, setShowRemoveDialog] = useState(false)

  const { mutate: updatePartner, isPending, error } = useUpdatePartner({
    onSuccess: () => onOpenChange(false),
  })

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<PartnerInput>({
    resolver: zodResolver(partnerInputSchema),
    defaultValues: {
      name: partner.name,
      email: partner.email ?? '',
      phone: partner.phone ?? '',
      investmentAmount: partner.investmentAmount,
      stakePercentage: partner.stakePercentage,
    },
  })

  useEffect(() => {
    if (partner) {
      reset({
        name: partner.name,
        email: partner.email ?? '',
        phone: partner.phone ?? '',
        investmentAmount: partner.investmentAmount,
        stakePercentage: partner.stakePercentage,
      })
    }
  }, [partner, reset])

  const watchedName = watch('name') || partner.name
  const watchedAmount = watch('investmentAmount') ?? partner.investmentAmount
  const watchedStake = watch('stakePercentage') ?? partner.stakePercentage

  const onSubmit = (data: PartnerInput) => {
    updatePartner({ id: partner.id, data: { ...data, email: data.email || undefined } })
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-125 border-l border-border p-0 flex flex-col overflow-hidden bg-background">
          <SheetHeader className="p-10 pb-6 flex-row justify-between items-center space-y-0">
            <SheetTitle className="text-3xl font-serif tracking-tight text-foreground italic">Edit Partner</SheetTitle>
            <div className="flex items-center gap-4">
              <button onClick={() => setShowRemoveDialog(true)} className="p-2 text-muted-foreground/30 hover:text-red-500 transition-colors">
                <Trash2 className="w-5 h-5" />
              </button>
              <SheetClose className="opacity-40 hover:opacity-100 transition-opacity text-foreground">
                <X className="w-5 h-5" />
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-10 pb-10 flex flex-col gap-10">
            <form id="edit-partner-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8 mt-4">
              {error && (
                <div className="bg-destructive/10 text-destructive text-[11px] font-bold p-3 tracking-wide">
                  {typeof error === 'string' ? error : 'Failed to update partner'}
                </div>
              )}
              <div className="grid gap-2">
                <Label className="text-[10px] tracking-widest uppercase opacity-40 font-bold text-foreground">Full Name</Label>
                <Input className="h-12 bg-muted border-none rounded-none text-[10px] font-bold tracking-widest focus-visible:bg-card focus-visible:ring-primary/20 text-foreground" {...register('name')} />
                {errors.name && <p className="text-[10px] text-destructive">{errors.name.message}</p>}
              </div>

              <div className="grid gap-2">
                <Label className="text-[10px] tracking-widest uppercase opacity-40 font-bold text-foreground">Email Address</Label>
                <Input className="h-12 bg-muted border-none rounded-none text-[10px] font-bold tracking-widest focus-visible:bg-card focus-visible:ring-primary/20 text-foreground" {...register('email')} />
                {errors.email && <p className="text-[10px] text-destructive">{errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label className="text-[10px] tracking-widest uppercase opacity-40 font-bold text-foreground">Phone</Label>
                  <Input className="h-12 bg-muted border-none rounded-none text-[10px] font-bold tracking-widest focus-visible:bg-card focus-visible:ring-primary/20 text-foreground" {...register('phone')} />
                </div>
                <div className="grid gap-2">
                  <Label className="text-[10px] tracking-widest uppercase opacity-40 font-bold text-foreground">Investment</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">₹</span>
                    <Input type="number" className="h-12 bg-muted border-none rounded-none pl-8 text-[10px] font-bold tracking-widest focus-visible:bg-card focus-visible:ring-primary/20 text-foreground" {...register('investmentAmount', { valueAsNumber: true })} />
                  </div>
                  {errors.investmentAmount && <p className="text-[10px] text-destructive">{errors.investmentAmount.message}</p>}
                </div>
              </div>

              <div className="grid gap-2">
                <Label className="text-[10px] tracking-widest uppercase opacity-40 font-bold text-foreground">Equity Stake (%)</Label>
                <div className="relative">
                  <Input type="number" step="0.01" className="h-12 bg-muted border-none rounded-none text-[10px] font-bold tracking-widest focus-visible:bg-card focus-visible:ring-primary/20 text-foreground" {...register('stakePercentage', { valueAsNumber: true })} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">%</span>
                </div>
                {errors.stakePercentage && <p className="text-[10px] text-destructive">{errors.stakePercentage.message}</p>}
              </div>
            </form>

            {/* Distribution Preview */}
            <div className="border border-primary/20 bg-primary/5 p-8 flex flex-col gap-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 w-1 bg-primary" />
              <div className="flex flex-col gap-1">
                <span className="text-[9px] tracking-[0.3em] font-bold text-primary uppercase">Live Distribution Preview</span>
                <div className="flex items-end justify-between mt-4">
                  <div className="flex flex-col gap-1">
                    <h4 className="text-2xl font-serif text-foreground tracking-tight">{watchedName}</h4>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      ₹{Number(watchedAmount).toLocaleString('en-IN')} &middot; {watchedStake}%
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-10 pt-6 border-t border-border flex items-center justify-between gap-6">
            <SheetClose className="text-[10px] font-bold uppercase tracking-widest opacity-40 hover:opacity-100 transition-all px-4 py-2 text-foreground">
              Cancel
            </SheetClose>
            <Button form="edit-partner-form" type="submit" disabled={isPending} className="h-14 flex-1 bg-primary text-black font-bold text-[11px] tracking-[0.2em] uppercase hover:bg-primary/90 rounded-none gap-2">
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>Save Changes</span> <ArrowRight className="w-4 h-4" /></>}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <RemovePartnerDialog
        isOpen={showRemoveDialog}
        onOpenChange={setShowRemoveDialog}
        onConfirm={() => {
          setShowRemoveDialog(false)
          onOpenChange(false)
        }}
        partnerId={partner.id}
        partnerName={partner.name}
        stakePercentage={partner.stakePercentage}
        remainingCount={totalPartners - 1}
      />
    </>
  )
}
