"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Customer, updateCustomerSchema, UpdateCustomerInput, recordPaymentSchema, RecordPaymentInput } from "@/schemas/customer.schema"
import { useUpdateCustomer, useCancelBooking } from "@/hooks/api/customer.hooks"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { X, Loader2, Phone, Mail, Building2, Layers, Hash, CreditCard, Pencil, Trash2, IndianRupee } from "lucide-react"

function formatINR(n: number) { return "₹" + n.toLocaleString("en-IN") }
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()
}

// ── Edit Details Form ───────────────────────────────
function EditForm({ customer, siteId, onClose }: { customer: Customer; siteId: string; onClose: () => void }) {
  const { mutate, isPending } = useUpdateCustomer({ onSuccess: onClose })
  const { register, handleSubmit, formState: { errors } } = useForm<UpdateCustomerInput>({
    resolver: zodResolver(updateCustomerSchema),
    defaultValues: { name: customer.name, phone: customer.phone ?? "", email: customer.email ?? "" },
  })

  return (
    <form onSubmit={handleSubmit((data) => mutate({ siteId, flatId: customer.flatId, customerId: customer.id, data: { name: data.name, phone: data.phone, email: data.email || undefined } }))} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Name</Label>
        <Input className="h-10 bg-muted border-none rounded-none text-sm" {...register("name")} />
        {errors.name && <p className="text-[10px] text-destructive">{errors.name.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Phone</Label>
          <Input className="h-10 bg-muted border-none rounded-none text-sm" {...register("phone")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Email</Label>
          <Input className="h-10 bg-muted border-none rounded-none text-sm" {...register("email")} />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={isPending} size="sm" className="flex-1 h-9 rounded-none font-bold text-[9px] tracking-widest uppercase">
          {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Save Changes"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onClose} className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase px-4">Cancel</Button>
      </div>
    </form>
  )
}

// ── Record Payment Form ─────────────────────────────
function PaymentForm({ customer, siteId, onClose }: { customer: Customer; siteId: string; onClose: () => void }) {
  const { mutate, isPending } = useUpdateCustomer({ onSuccess: onClose })
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RecordPaymentInput>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: { amountPaid: 0 },
  })

  const paymentAmount = watch("amountPaid") || 0
  const newTotal = customer.amountPaid + Number(paymentAmount)
  const newRemaining = Math.max(0, customer.sellingPrice - newTotal)

  return (
    <form onSubmit={handleSubmit((data) => mutate({
      siteId,
      flatId: customer.flatId,
      customerId: customer.id,
      data: { amountPaid: customer.amountPaid + Number(data.amountPaid) },
    }))} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Payment Amount</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
          <Input type="number" min={0} max={customer.remaining} className="h-10 pl-8 bg-muted border-none rounded-none text-sm" {...register("amountPaid", { valueAsNumber: true })} />
        </div>
        {errors.amountPaid && <p className="text-[10px] text-destructive">{errors.amountPaid.message}</p>}
      </div>

      {/* Live preview */}
      <div className="border border-border divide-y divide-border">
        <div className="flex justify-between px-4 py-2.5">
          <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">Current Paid</span>
          <span className="text-sm font-serif">{formatINR(customer.amountPaid)}</span>
        </div>
        <div className="flex justify-between px-4 py-2.5">
          <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">+ This Payment</span>
          <span className="text-sm font-serif text-emerald-600">+{formatINR(Number(paymentAmount))}</span>
        </div>
        <div className="flex justify-between px-4 py-2.5 bg-muted/30">
          <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">New Remaining</span>
          <span className="text-sm font-serif text-primary">{formatINR(newRemaining)}</span>
        </div>
      </div>

      {newTotal >= customer.sellingPrice && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 text-[10px] font-bold text-emerald-600 tracking-widest uppercase text-center">
          Full payment — flat will be marked as SOLD
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending} size="sm" className="flex-1 h-9 rounded-none font-bold text-[9px] tracking-widest uppercase">
          {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Confirm Payment"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onClose} className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase px-4">Cancel</Button>
      </div>
    </form>
  )
}

// ── Cancel Confirm ──────────────────────────────────
function CancelConfirm({ customer, siteId, onClose, onDone }: { customer: Customer; siteId: string; onClose: () => void; onDone: () => void }) {
  const { mutate, isPending } = useCancelBooking({ onSuccess: onDone })
  const flatDisplayName = customer.customFlatId || `Flat ${customer.flatNumber}`
  const floorDisplayName = customer.floorName || `Floor ${customer.floorNumber}`

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-red-500/10 border border-red-500/20 p-4">
        <p className="text-sm text-foreground font-serif">Cancel booking for <strong>{customer.name}</strong>?</p>
        <p className="text-[10px] text-muted-foreground mt-1">{flatDisplayName} ({floorDisplayName}) will be set back to AVAILABLE. Customer record will be removed.</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => mutate({ siteId, flatId: customer.flatId, customerId: customer.id })} disabled={isPending} variant="destructive" size="sm"
          className="flex-1 h-9 rounded-none font-bold text-[9px] tracking-widest uppercase"
        >{isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Cancel Booking"}</Button>
        <Button variant="outline" size="sm" onClick={onClose} className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase px-4">Keep</Button>
      </div>
    </div>
  )
}

// ── Main Panel ──────────────────────────────────────
export function CustomerProfile({
  customer,
  siteId,
  siteName,
  onClose,
}: {
  customer: Customer
  siteId: string
  siteName?: string
  onClose: () => void
}) {
  const [mode, setMode] = useState<"view" | "edit" | "pay" | "cancel">("view")

  const pct = customer.sellingPrice > 0 ? Math.min(100, (customer.amountPaid / customer.sellingPrice) * 100) : 0
  const isSold = customer.flatStatus === "SOLD"

  const flatDisplayName = customer.customFlatId || `Flat ${customer.flatNumber}`
  const floorDisplayName = customer.floorName || `Floor ${customer.floorNumber}`

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="flex-1 bg-black/20" onClick={onClose} />
      <div className="w-full max-w-md bg-background border-l border-border flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-300 overflow-y-auto">

        {/* Header */}
        <div className="px-8 pt-8 pb-5 border-b border-border">
          <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40 mb-2">Customer Profile</p>
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-serif tracking-tight text-foreground">{customer.name}</h2>
              <div className="flex items-center gap-3 mt-2">
                <span className={cn(
                  "px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase",
                  isSold ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"
                )}>
                  {customer.flatStatus}
                </span>
                <span className="text-[9px] font-bold tracking-widest text-muted-foreground/40">
                  {flatDisplayName} · {floorDisplayName}
                </span>
              </div>
            </div>
            <button onClick={onClose} className="text-muted-foreground/40 hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-8 py-6 flex-1 flex flex-col gap-6">

          {/* Contact Info */}
          <div className="flex flex-col gap-3">
            <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40">Contact</p>
            <div className="flex flex-col gap-2">
              {customer.phone && (
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Phone className="w-3.5 h-3.5 text-muted-foreground/40" /> {customer.phone}
                </div>
              )}
              {customer.email && (
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground/40" /> {customer.email}
                </div>
              )}
            </div>
          </div>

          {/* Property Info */}
          <div className="flex flex-col gap-3">
            <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40">Property</p>
            <div className="grid grid-cols-2 gap-3">
              {siteName && (
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Building2 className="w-3.5 h-3.5 text-muted-foreground/40" /> {siteName}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-foreground">
                <Layers className="w-3.5 h-3.5 text-muted-foreground/40" /> {floorDisplayName}
              </div>
              <div className="flex items-center gap-2 text-sm text-foreground">
                <Hash className="w-3.5 h-3.5 text-muted-foreground/40" /> {flatDisplayName}
              </div>
              <div className="flex items-center gap-2 text-sm text-foreground">
                <CreditCard className="w-3.5 h-3.5 text-muted-foreground/40" /> {formatDate(customer.createdAt)}
              </div>
            </div>
          </div>

          {/* Payment Breakdown */}
          <div className="flex flex-col gap-3">
            <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40">Payment</p>
            <div className="border border-border divide-y divide-border">
              <div className="flex justify-between px-4 py-3">
                <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">Selling Price</span>
                <span className="text-sm font-serif">{formatINR(customer.sellingPrice)}</span>
              </div>
              <div className="flex justify-between px-4 py-3">
                <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">Booking Amount</span>
                <span className="text-sm font-serif">{formatINR(customer.bookingAmount)}</span>
              </div>
              <div className="flex justify-between px-4 py-3">
                <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">Total Paid</span>
                <span className="text-sm font-serif text-emerald-600">{formatINR(customer.amountPaid)}</span>
              </div>
              <div className="flex justify-between px-4 py-3 bg-muted/30">
                <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/50">Remaining</span>
                <span className={cn("text-lg font-serif", customer.remaining > 0 ? "text-red-500" : "text-emerald-600")}>
                  {formatINR(customer.remaining)}
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">Payment Progress</span>
                <span className="text-[9px] font-bold tracking-widest text-primary">{pct.toFixed(1)}%</span>
              </div>
              <div className="h-2 bg-muted overflow-hidden">
                <div className={cn("h-full transition-all", isSold ? "bg-emerald-500" : "bg-primary")} style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>

          {/* Action Forms */}
          {mode === "edit" && <EditForm customer={customer} siteId={siteId} onClose={() => setMode("view")} />}
          {mode === "pay" && <PaymentForm customer={customer} siteId={siteId} onClose={onClose} />}
          {mode === "cancel" && <CancelConfirm customer={customer} siteId={siteId} onClose={() => setMode("view")} onDone={onClose} />}
        </div>

        {/* Footer Actions */}
        {mode === "view" && (
          <div className="px-8 py-5 border-t border-border flex gap-2">
            {customer.remaining > 0 && (
              <Button onClick={() => setMode("pay")} className="flex-1 h-11 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5">
                <IndianRupee className="w-3.5 h-3.5" /> Record Payment
              </Button>
            )}
            <Button variant="outline" onClick={() => setMode("edit")} className="h-11 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5 px-4">
              <Pencil className="w-3.5 h-3.5" /> Edit
            </Button>
            {customer.flatStatus === "BOOKED" && (
              <Button variant="outline" onClick={() => setMode("cancel")}
                className="h-11 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5 px-4 text-red-500 border-red-500/30 hover:bg-red-500/5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Cancel
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
