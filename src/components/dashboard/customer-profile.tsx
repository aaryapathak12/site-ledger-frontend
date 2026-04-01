"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Customer, updateCustomerSchema, UpdateCustomerInput, recordPaymentSchema, RecordPaymentInput } from "@/schemas/customer.schema"
import { useUpdateCustomer, useCancelBooking, useCustomerPayments, useRecordCustomerPayment } from "@/hooks/api/customer.hooks"
import { useSite } from "@/hooks/api/site.hooks"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { X, Loader2, Phone, Mail, Building2, Layers, Hash, CreditCard, Pencil, Trash2, IndianRupee, Download } from "lucide-react"
import { RecordPaymentModal } from "./record-payment-modal"

function formatINR(n: number) { return "₹" + n.toLocaleString("en-IN") }
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()
}

function toDateInputValue(iso?: string) {
  if (!iso) return new Date().toISOString().slice(0, 10)
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString().slice(0, 10)
  return parsed.toISOString().slice(0, 10)
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function formatReceiptDate(value: string) {
  const parts = value.split("-")
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return value
}

type CustomerPaymentHistoryItem = {
  id: string
  amount: number
  note: string | null
  createdAt: string
}

type EditableReceiptPaymentRow = {
  id: string
  paidDate: string
  paidAmount: number
  paymentMode: string
  comment: string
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
// The PaymentForm is handled by RecordPaymentModal now.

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

// ── Receipt Editor + Download ───────────────────────
function ReceiptEditorModal({
  customer,
  siteName,
  siteAddress,
  payments,
  onClose,
}: {
  customer: Customer
  siteName?: string
  siteAddress?: string
  payments: CustomerPaymentHistoryItem[]
  onClose: () => void
}) {
  const today = new Date().toISOString().slice(0, 10)
  const defaultFlatName = customer.customFlatId || `Flat ${customer.flatNumber}`
  const defaultFloorName = customer.floorName || `Floor ${customer.floorNumber}`

  const [receiptDate, setReceiptDate] = useState(today)
  const [registrationDate, setRegistrationDate] = useState(toDateInputValue(customer.createdAt))
  const [deadlineDate, setDeadlineDate] = useState(toDateInputValue(customer.createdAt))

  const [customerName, setCustomerName] = useState(customer.name)
  const [customerPhone, setCustomerPhone] = useState(customer.phone ?? "")
  const [customerAddress, setCustomerAddress] = useState(siteAddress ?? "")
  const [panNumber, setPanNumber] = useState("")

  const [projectName, setProjectName] = useState(siteName || "SEVEN-STAR VILLA")
  const [rate, setRate] = useState(customer.sellingPrice.toLocaleString("en-IN"))
  const [area, setArea] = useState("")
  const [floorName, setFloorName] = useState(defaultFloorName)
  const [flatNo, setFlatNo] = useState(defaultFlatName)
  const [loanAmount, setLoanAmount] = useState(customer.sellingPrice.toFixed(2))

  const [propertyAddress, setPropertyAddress] = useState(siteAddress || "")
  const [propertyReference, setPropertyReference] = useState(`CUST-${customer.id.slice(-6).toUpperCase()}`)
  const [vatLabel, setVatLabel] = useState("VAT")

  const [propertyCost, setPropertyCost] = useState(customer.sellingPrice)
  const [vatServiceTax, setVatServiceTax] = useState(0)
  const [waterMseb, setWaterMseb] = useState(0)
  const [advocateFees, setAdvocateFees] = useState(0)
  const [oneTimeMaintenance, setOneTimeMaintenance] = useState(0)
  const [stampDuty, setStampDuty] = useState(0)
  const [amountInWords, setAmountInWords] = useState(`Rupees ${customer.sellingPrice.toLocaleString("en-IN")} Only`)

  const buildPaymentRows = (rows: CustomerPaymentHistoryItem[]): EditableReceiptPaymentRow[] => {
    if (rows.length > 0) {
      return rows.map((p) => ({
        id: p.id,
        paidDate: toDateInputValue(p.createdAt),
        paidAmount: p.amount,
        paymentMode: "Cash",
        comment: p.note ?? "",
      }))
    }

    return [{
      id: "initial",
      paidDate: toDateInputValue(customer.createdAt),
      paidAmount: customer.amountPaid,
      paymentMode: "Cash",
      comment: "",
    }]
  }

  const [paymentRows, setPaymentRows] = useState<EditableReceiptPaymentRow[]>(buildPaymentRows(payments))

  useEffect(() => {
    setPaymentRows(buildPaymentRows(payments))
  }, [payments])

  const totalInvoice = propertyCost + vatServiceTax + waterMseb + advocateFees + oneTimeMaintenance + stampDuty
  const totalReceived = paymentRows.reduce((sum, row) => sum + (Number(row.paidAmount) || 0), 0)
  const totalPending = Math.max(0, totalInvoice - totalReceived)

  const updatePaymentRow = (id: string, key: keyof EditableReceiptPaymentRow, value: string | number) => {
    setPaymentRows((prev) => prev.map((row) => row.id === id ? { ...row, [key]: value } : row))
  }

  const addPaymentRow = () => {
    setPaymentRows((prev) => [...prev, {
      id: `manual-${Date.now()}`,
      paidDate: today,
      paidAmount: 0,
      paymentMode: "Cash",
      comment: "",
    }])
  }

  const removePaymentRow = (id: string) => {
    setPaymentRows((prev) => prev.filter((row) => row.id !== id))
  }

  const handleDownloadReceipt = () => {
    const paymentRowsHtml = paymentRows.map((row, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(row.paidDate ? formatReceiptDate(row.paidDate) : "-")}</td>
        <td style="text-align:right;">${(Number(row.paidAmount) || 0).toLocaleString("en-IN")}</td>
        <td>${escapeHtml(row.paymentMode || "-")}</td>
        <td>${escapeHtml(row.comment || "-")}</td>
      </tr>
    `).join("")

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>Receipt - ${escapeHtml(customerName)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 12px; color: #111; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #333; padding: 5px 7px; font-size: 12px; vertical-align: top; }
          th { background: #e8e8e8; font-weight: 700; }
          .mt { margin-top: 8px; }
          .service-tax { text-align: right; margin-top: 6px; font-size: 12px; font-weight: 700; }
          .muted { color: #333; font-style: italic; text-align: center; margin-top: 4px; font-size: 12px; }
          .sign-row { display: flex; justify-content: space-between; margin-top: 24px; font-size: 12px; font-weight: 700; }
          .right { text-align: right; }
        </style>
      </head>
      <body>
        <table>
          <tr>
            <th>Rec. Date : ${escapeHtml(formatReceiptDate(receiptDate))}</th>
            <th>Reg. Date : ${escapeHtml(formatReceiptDate(registrationDate))}</th>
            <th>Deadline Date : ${escapeHtml(formatReceiptDate(deadlineDate))}</th>
          </tr>
          <tr>
            <td>
              <strong># Customer Detail</strong><br />
              ${escapeHtml(customerName)}<br />
              ${escapeHtml(customerPhone)}<br />
              ${escapeHtml(customerAddress)}<br />
              PAN No. ${escapeHtml(panNumber)}
            </td>
            <td>
              <strong># ${escapeHtml(projectName)}</strong><br />
              Rate : ${escapeHtml(rate)}<br />
              Area : ${escapeHtml(area)}<br />
              Floor : ${escapeHtml(floorName)}<br />
              Flat No : ${escapeHtml(flatNo)}<br />
              Loan Amount : ${escapeHtml(loanAmount)}
            </td>
            <td>
              <strong># Property Address</strong><br />
              ${escapeHtml(propertyAddress)}<br />
              ${escapeHtml(propertyReference)}<br />
              ${escapeHtml(vatLabel)}
            </td>
          </tr>
        </table>

        <div class="service-tax">SERVICE Tax</div>

        <table class="mt">
          <tr>
            <th>Property Cost</th>
            <th>VAT &amp; Service Tax</th>
            <th>Water &amp; MSEB</th>
            <th>Advocate Fees</th>
            <th>One Time Maintenance</th>
            <th>Stamp Duty</th>
            <th>Amount</th>
          </tr>
          <tr>
            <td class="right">${propertyCost.toLocaleString("en-IN")}</td>
            <td class="right">${vatServiceTax.toLocaleString("en-IN")}</td>
            <td class="right">${waterMseb.toLocaleString("en-IN")}</td>
            <td class="right">${advocateFees.toLocaleString("en-IN")}</td>
            <td class="right">${oneTimeMaintenance.toLocaleString("en-IN")}</td>
            <td class="right">${stampDuty.toLocaleString("en-IN")}</td>
            <td class="right">${totalInvoice.toLocaleString("en-IN")}</td>
          </tr>
        </table>
        <div class="muted">In Words : ${escapeHtml(amountInWords || "-")}</div>

        <table class="mt">
          <tr><th colspan="5" style="text-align:left;"># Payment Details</th></tr>
          <tr>
            <th>Sr</th>
            <th>Paid Date</th>
            <th>Paid Amount</th>
            <th>Payment Mode</th>
            <th>Comment</th>
          </tr>
          ${paymentRowsHtml}
          <tr>
            <td colspan="3"><strong>Total Received Payment : ${totalReceived.toLocaleString("en-IN")}</strong></td>
            <td colspan="2" class="right"><strong>Total Pending Payment : ${totalPending.toLocaleString("en-IN")}</strong></td>
          </tr>
        </table>

        <div class="sign-row">
          <span>Customer Sign</span>
          <span>For, MSP ERP</span>
        </div>
      </body>
      </html>
    `

    const printWindow = window.open("", "_blank", "width=1000,height=800")
    if (!printWindow) return
    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
    }, 150)
  }

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 px-4 py-6">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-background border border-border">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between sticky top-0 bg-background z-10">
          <div>
            <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40">Receipt Editor</p>
            <h3 className="text-lg font-serif text-foreground">Edit Receipt Before Download</h3>
          </div>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-foreground/40 hover:text-foreground" /></button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Receipt Date</Label>
              <Input type="date" value={receiptDate} onChange={(e) => setReceiptDate(e.target.value)} className="h-10 bg-muted border-none rounded-none" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Registration Date</Label>
              <Input type="date" value={registrationDate} onChange={(e) => setRegistrationDate(e.target.value)} className="h-10 bg-muted border-none rounded-none" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Deadline Date</Label>
              <Input type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} className="h-10 bg-muted border-none rounded-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="border border-border p-4 space-y-2">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Customer Detail</p>
              <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Customer Name" />
              <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Phone" />
              <Input value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Address" />
              <Input value={panNumber} onChange={(e) => setPanNumber(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="PAN No" />
            </div>

            <div className="border border-border p-4 space-y-2">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Project Detail</p>
              <Input value={projectName} onChange={(e) => setProjectName(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Project Name" />
              <Input value={rate} onChange={(e) => setRate(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Rate" />
              <Input value={area} onChange={(e) => setArea(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Area" />
              <Input value={floorName} onChange={(e) => setFloorName(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Floor" />
              <Input value={flatNo} onChange={(e) => setFlatNo(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Flat / Shop No" />
              <Input value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Loan Amount" />
            </div>

            <div className="border border-border p-4 space-y-2">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Property Address</p>
              <Input value={propertyAddress} onChange={(e) => setPropertyAddress(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Address" />
              <Input value={propertyReference} onChange={(e) => setPropertyReference(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Reference No" />
              <Input value={vatLabel} onChange={(e) => setVatLabel(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="VAT Label" />
            </div>
          </div>

          <div className="border border-border p-4 space-y-3">
            <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Cost Breakup</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-2">
              <Input type="number" value={propertyCost} onChange={(e) => setPropertyCost(Number(e.target.value) || 0)} className="h-9 bg-muted border-none rounded-none" placeholder="Property Cost" />
              <Input type="number" value={vatServiceTax} onChange={(e) => setVatServiceTax(Number(e.target.value) || 0)} className="h-9 bg-muted border-none rounded-none" placeholder="VAT & Tax" />
              <Input type="number" value={waterMseb} onChange={(e) => setWaterMseb(Number(e.target.value) || 0)} className="h-9 bg-muted border-none rounded-none" placeholder="Water & MSEB" />
              <Input type="number" value={advocateFees} onChange={(e) => setAdvocateFees(Number(e.target.value) || 0)} className="h-9 bg-muted border-none rounded-none" placeholder="Advocate Fees" />
              <Input type="number" value={oneTimeMaintenance} onChange={(e) => setOneTimeMaintenance(Number(e.target.value) || 0)} className="h-9 bg-muted border-none rounded-none" placeholder="Maintenance" />
              <Input type="number" value={stampDuty} onChange={(e) => setStampDuty(Number(e.target.value) || 0)} className="h-9 bg-muted border-none rounded-none" placeholder="Stamp Duty" />
              <div className="h-9 px-3 flex items-center bg-muted text-sm font-bold">{formatINR(totalInvoice)}</div>
            </div>
            <Input value={amountInWords} onChange={(e) => setAmountInWords(e.target.value)} className="h-9 bg-muted border-none rounded-none" placeholder="Amount in words" />
          </div>

          <div className="border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Payment Details</p>
              <Button size="sm" variant="outline" onClick={addPaymentRow} className="h-8 rounded-none text-[9px] font-bold tracking-widest uppercase">Add Row</Button>
            </div>

            <div className="space-y-2">
              {paymentRows.map((row, idx) => (
                <div key={row.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="md:col-span-1 text-xs text-muted-foreground">#{idx + 1}</div>
                  <Input type="date" value={row.paidDate} onChange={(e) => updatePaymentRow(row.id, "paidDate", e.target.value)} className="md:col-span-2 h-9 bg-muted border-none rounded-none" />
                  <Input type="number" value={row.paidAmount} onChange={(e) => updatePaymentRow(row.id, "paidAmount", Number(e.target.value) || 0)} className="md:col-span-2 h-9 bg-muted border-none rounded-none" placeholder="Amount" />
                  <Input value={row.paymentMode} onChange={(e) => updatePaymentRow(row.id, "paymentMode", e.target.value)} className="md:col-span-2 h-9 bg-muted border-none rounded-none" placeholder="Mode" />
                  <Input value={row.comment} onChange={(e) => updatePaymentRow(row.id, "comment", e.target.value)} className="md:col-span-4 h-9 bg-muted border-none rounded-none" placeholder="Comment" />
                  <Button type="button" variant="outline" onClick={() => removePaymentRow(row.id)} className="md:col-span-1 h-9 rounded-none text-[10px]">X</Button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div className="border border-border px-3 py-2 font-bold">Total Received Payment: {formatINR(totalReceived)}</div>
              <div className="border border-border px-3 py-2 font-bold text-right">Total Pending Payment: {formatINR(totalPending)}</div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-border flex justify-end gap-2 sticky bottom-0 bg-background">
          <Button variant="outline" onClick={onClose} className="h-10 rounded-none text-[10px] font-bold tracking-widest uppercase">Cancel</Button>
          <Button onClick={handleDownloadReceipt} className="h-10 rounded-none text-[10px] font-bold tracking-widest uppercase gap-2">
            <Download className="w-3.5 h-3.5" /> Download Receipt
          </Button>
        </div>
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
  const [mode, setMode] = useState<"view" | "edit" | "cancel">("view")
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false)
  const { mutate: recordPayment, isPending: isPaying } = useRecordCustomerPayment({ 
    onSuccess: () => {
      setIsPaymentModalOpen(false)
      onClose()
    }
  })
  const { data: paymentHistoryData } = useCustomerPayments(customer.id)
  const { data: siteData } = useSite(siteId)

  const paymentHistory = (paymentHistoryData?.data?.payments ?? []) as CustomerPaymentHistoryItem[]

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
          <div className="flex flex-col gap-4">
            {/* Visually Striking Remaining Balance Hero */}
            <div className={cn(
              "flex flex-col items-center justify-center py-8 border",
              customer.remaining > 0 
                ? "bg-red-500/5 border-red-500/20" 
                : "bg-emerald-500/5 border-emerald-500/20"
            )}>
              <span className={cn(
                "text-[10px] font-bold tracking-[0.3em] uppercase mb-2",
                customer.remaining > 0 ? "text-red-500/70" : "text-emerald-600/70"
              )}>
                {customer.remaining > 0 ? "Remaining Balance" : "Fully Paid"}
              </span>
              <span className={cn(
                "text-5xl font-sans font-bold tracking-tighter",
                customer.remaining > 0 ? "text-red-500" : "text-emerald-600"
              )}>
                {formatINR(customer.remaining)}
              </span>
            </div>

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
          {mode === "cancel" && <CancelConfirm customer={customer} siteId={siteId} onClose={() => setMode("view")} onDone={onClose} />}
        </div>

        {isPaymentModalOpen && (
          <RecordPaymentModal
            title={`Customer: ${customer.name}`}
            totalAmount={customer.sellingPrice}
            currentlyPaid={customer.amountPaid}
            entityType="customer-booking"
            entityId={customer.id}
            onSubmit={(amount, _date, note) => recordPayment({ customerId: customer.id, data: { amount, note } })}
            onClose={() => setIsPaymentModalOpen(false)}
            isPending={isPaying}
          />
        )}

        {isReceiptModalOpen && (
          <ReceiptEditorModal
            customer={customer}
            siteName={siteName}
            siteAddress={siteData?.data?.site?.address}
            payments={paymentHistory}
            onClose={() => setIsReceiptModalOpen(false)}
          />
        )}

        {/* Footer Actions */}
        {mode === "view" && (
          <div className="px-8 py-5 border-t border-border flex gap-2">
            {customer.remaining > 0 && (
              <Button onClick={() => setIsPaymentModalOpen(true)} className="flex-1 h-11 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5">
                <IndianRupee className="w-3.5 h-3.5" /> Record Payment
              </Button>
            )}
            <Button variant="outline" onClick={() => setIsReceiptModalOpen(true)} className="h-11 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5 px-4">
              <Download className="w-3.5 h-3.5" /> Receipt
            </Button>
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
