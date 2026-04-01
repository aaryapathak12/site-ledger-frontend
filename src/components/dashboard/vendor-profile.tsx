"use client"

import { useVendor, useVendorTransactions } from "@/hooks/api/vendor.hooks"
import { cn } from "@/lib/utils"
import { X, Phone, Mail, Loader2 } from "lucide-react"

function formatINR(n: number) { return "₹" + n.toLocaleString("en-IN") }
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()
}

const TYPE_COLORS: Record<string, string> = {
  ELECTRICIAN: "text-amber-600 border-amber-500/20 bg-amber-500/10",
  PLUMBER: "text-blue-600 border-blue-500/20 bg-blue-500/10",
  SUPPLIER: "text-emerald-600 border-emerald-500/20 bg-emerald-500/10",
  PAINTER: "text-rose-600 border-rose-500/20 bg-rose-500/10",
  ARCHITECT: "text-primary border-primary/20 bg-primary/10",
}

export function VendorProfile({ vendorId, onClose }: { vendorId: string; onClose: () => void }) {
  const { data: profileData, isLoading: loadingProfile } = useVendor(vendorId)
  const { data: txData, isLoading: loadingTx } = useVendorTransactions(vendorId)

  const vendor = profileData?.data?.vendor
  const transactions = txData?.data?.transactions ?? []
  const totalPaid = txData?.data?.totalPaid ?? 0

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="flex-1 bg-black/20" onClick={onClose} />
      <div className="w-full max-w-md bg-background border-l border-border flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-300 overflow-y-auto">

        {loadingProfile ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : !vendor ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">Vendor not found.</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-8 pt-8 pb-5 border-b border-border">
              <div className="flex items-start justify-between">
                <div>
                  <span className={cn(
                    "inline-block px-2.5 py-1 text-[9px] font-bold tracking-widest uppercase border mb-3",
                    TYPE_COLORS[vendor.type] ?? "text-muted-foreground border-border bg-muted"
                  )}>
                    {vendor.type}
                  </span>
                  <h2 className="text-2xl font-serif tracking-tight text-foreground">{vendor.name}</h2>
                </div>
                <button onClick={onClose} className="text-muted-foreground/40 hover:text-foreground transition-colors mt-0.5">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Contact Directory */}
            <div className="px-8 py-6 border-b border-border flex flex-col gap-4">
              <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-primary">Contact Directory</p>
              <div className="grid grid-cols-2 gap-4">
                {vendor.email && (
                  <div>
                    <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">Email</p>
                    <p className="text-sm text-foreground mt-0.5 flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-muted-foreground/40" /> {vendor.email}
                    </p>
                  </div>
                )}
                {vendor.phone && (
                  <div>
                    <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">Phone</p>
                    <p className="text-sm text-foreground mt-0.5 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-muted-foreground/40" /> {vendor.phone}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Financial Overview */}
            <div className="px-8 py-6 border-b border-border flex flex-col gap-3">
              <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-primary">Financial Overview</p>
              <div className="flex items-end gap-8">
                <div>
                  <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">Total Paid</p>
                  <p className="text-2xl font-sans font-bold text-foreground tracking-tight">{formatINR(vendor.totalExpenses)}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">Transactions</p>
                  <p className="text-lg font-sans font-bold text-foreground">{vendor.expenseCount}</p>
                </div>
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="px-8 py-6 flex-1 flex flex-col gap-3">
              <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-primary">Recent Expenses</p>

              {loadingTx ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : transactions.length === 0 ? (
                <p className="text-sm text-muted-foreground italic py-4">No expenses recorded yet.</p>
              ) : (
                <div className="flex flex-col gap-0 border border-border divide-y divide-border">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="px-4 py-3 flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-serif text-foreground truncate">
                          {tx.description || tx.reason || "Vendor payment"}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">
                            {formatDate(tx.createdAt)}
                          </span>
                          {tx.siteName && (
                            <>
                              <span className="text-muted-foreground/20">·</span>
                              <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40 truncate">
                                {tx.siteName}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-sm font-serif text-red-500 ml-4 shrink-0">
                        {formatINR(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {totalPaid > 0 && (
                <div className="mt-auto pt-4 border-t border-border flex justify-between items-center">
                  <span className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">Total Paid</span>
                  <span className="text-lg font-serif text-foreground">{formatINR(totalPaid)}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
