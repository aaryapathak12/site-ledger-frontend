'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import {
  useInvestors, useCreateInvestor, useUpdateInvestor, useDeleteInvestor,
  useTransactions, useAddTransaction, useReturnInvestment, usePayInterest,
} from '@/hooks/api/investor.hooks';
import { useSites } from '@/hooks/api/site.hooks';
import {
  createInvestorSchema, CreateInvestorInput, updateInvestorSchema, UpdateInvestorInput,
  transactionSchema, TransactionInput, Investor, Transaction,
} from '@/schemas/investor.schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
  Loader2, Plus, X, Phone, Pencil, Trash2, ArrowDownLeft, ArrowUpRight, Eye,
} from 'lucide-react';

function formatINR(n: number) { return '₹' + n.toLocaleString('en-IN'); }
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
}

const AVATAR_COLORS = ['bg-teal-600','bg-blue-600','bg-amber-500','bg-rose-600','bg-violet-600','bg-emerald-600'];
function avatarColor(name: string) { return AVATAR_COLORS[(name.charCodeAt(0) + (name.charCodeAt(1) || 0)) % AVATAR_COLORS.length]; }
function initials(name: string) { const p = name.trim().split(' '); return (p[0][0] + (p[1]?.[0] || '')).toUpperCase(); }

// ── Side Panel ──────────────────────────────────────
function Panel({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="flex-1 bg-black/20" onClick={onClose} />
      <div className="w-full max-w-md bg-background border-l border-border flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-300 overflow-y-auto">
        <div className="px-8 pt-8 pb-5 border-b border-border">
          {subtitle && <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40 mb-2">{subtitle}</p>}
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-serif tracking-tight text-foreground">{title}</h2>
            <button onClick={onClose} className="text-muted-foreground/40 hover:text-foreground transition-colors"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="px-8 py-6 flex-1">{children}</div>
      </div>
    </div>
  );
}

// ── Add Investor Form ───────────────────────────────
function AddInvestorForm({ onClose }: { onClose: () => void }) {
  const { mutate: create, isPending } = useCreateInvestor({ onSuccess: onClose });
  const { data: sitesData } = useSites();
  const sites = sitesData?.data?.sites ?? [];

  const { register, handleSubmit, watch, control, formState: { errors } } = useForm<CreateInvestorInput>({
    resolver: zodResolver(createInvestorSchema),
    defaultValues: { type: 'EQUITY', equityPercentage: 0, fixedRate: 0 },
  });
  const investorType = watch('type');

  const onSubmit = (data: CreateInvestorInput) => {
    create({
      ...data,
      siteId: data.type === 'EQUITY' ? data.siteId : undefined,
      equityPercentage: data.type === 'EQUITY' ? data.equityPercentage : undefined,
      fixedRate: data.type === 'FIXED_RATE' ? data.fixedRate : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      {/* Type Toggle */}
      <Controller control={control} name="type" render={({ field }) => (
        <div className="grid grid-cols-2 gap-3">
          {(['EQUITY', 'FIXED_RATE'] as const).map((t) => (
            <button key={t} type="button" onClick={() => field.onChange(t)}
              className={cn('p-3 border-2 text-[10px] font-bold tracking-widest uppercase transition-all',
                field.value === t ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-muted-foreground/30'
              )}
            >
              {t === 'EQUITY' ? 'Equity (Site)' : 'Fixed Rate (Company)'}
            </button>
          ))}
        </div>
      )} />

      <div className="flex flex-col gap-1.5">
        <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Full Name</Label>
        <Input placeholder="Investor name" className="h-11 bg-muted border-none rounded-none text-sm" {...register('name')} />
        {errors.name && <p className="text-[10px] text-destructive">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Contact Number</Label>
        <Input placeholder="+91 XXXXX XXXXX" className="h-11 bg-muted border-none rounded-none text-sm" {...register('phone')} />
      </div>

      {investorType === 'EQUITY' && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Select Site</Label>
            <select {...register('siteId')} className="h-11 bg-muted border-none text-sm px-3 outline-none focus:ring-2 focus:ring-primary">
              <option value="">Choose site...</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Equity Percentage (%)</Label>
            <div className="relative">
              <Input type="number" step="0.01" min={0} max={100} className="h-11 bg-muted border-none rounded-none text-sm pr-8" {...register('equityPercentage', { valueAsNumber: true })} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
            </div>
          </div>
        </>
      )}

      {investorType === 'FIXED_RATE' && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Fixed Rate (% per annum)</Label>
          <div className="relative">
            <Input type="number" step="0.01" min={0} className="h-11 bg-muted border-none rounded-none text-sm pr-8" {...register('fixedRate', { valueAsNumber: true })} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
          </div>
        </div>
      )}

      <Button type="submit" disabled={isPending} className="h-12 rounded-none font-bold tracking-widest uppercase text-[10px] gap-2 mt-2">
        {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Investor'}
      </Button>
    </form>
  );
}

// ── Update Investor Form ────────────────────────────
function UpdateInvestorForm({ investor, onClose }: { investor: Investor; onClose: () => void }) {
  const { mutate: update, isPending } = useUpdateInvestor({ onSuccess: onClose });
  const { register, handleSubmit, formState: { errors } } = useForm<UpdateInvestorInput>({
    resolver: zodResolver(updateInvestorSchema),
    defaultValues: {
      name: investor.name,
      phone: investor.phone ?? '',
      equityPercentage: investor.equityPercentage ?? 0,
      fixedRate: investor.fixedRate ?? 0,
    },
  });

  return (
    <form onSubmit={handleSubmit((data) => update({ id: investor.id, data }))} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Full Name</Label>
        <Input className="h-11 bg-muted border-none rounded-none text-sm" {...register('name')} />
        {errors.name && <p className="text-[10px] text-destructive">{errors.name.message}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Contact Number</Label>
        <Input className="h-11 bg-muted border-none rounded-none text-sm" {...register('phone')} />
      </div>
      {investor.type === 'EQUITY' && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Equity Percentage (%)</Label>
          <div className="relative">
            <Input type="number" step="0.01" min={0} max={100} className="h-11 bg-muted border-none rounded-none text-sm pr-8" {...register('equityPercentage', { valueAsNumber: true })} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
          </div>
        </div>
      )}
      {investor.type === 'FIXED_RATE' && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground/50">Fixed Rate (%)</Label>
          <div className="relative">
            <Input type="number" step="0.01" min={0} className="h-11 bg-muted border-none rounded-none text-sm pr-8" {...register('fixedRate', { valueAsNumber: true })} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
          </div>
        </div>
      )}
      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={isPending} className="flex-1 h-12 rounded-none font-bold tracking-widest uppercase text-[10px]">
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Investor'}
        </Button>
        <Button type="button" variant="outline" onClick={onClose} className="h-12 rounded-none font-bold tracking-widest uppercase text-[10px] px-6">Cancel</Button>
      </div>
    </form>
  );
}

// ── Transaction History Modal ───────────────────────
function TransactionModal({ investor, onClose }: { investor: Investor; onClose: () => void }) {
  const { data, isLoading } = useTransactions(investor.id);
  const [addMode, setAddMode] = useState<'invest' | 'return' | 'interest' | null>(null);
  const { mutate: addTx, isPending: addingTx } = useAddTransaction({ onSuccess: () => setAddMode(null) });
  const { mutate: returnTx, isPending: returningTx } = useReturnInvestment({ onSuccess: () => setAddMode(null) });
  const { mutate: payInterest, isPending: payingInterest } = usePayInterest({ onSuccess: () => setAddMode(null) });
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema),
  });
  const [calcResult, setCalcResult] = useState<{ annual: number; monthly: number; daily: number } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const transactions: Transaction[] = data?.data?.transactions ?? [];
  const totalInvested = data?.data?.totalInvested ?? investor.totalInvested;
  const isPending = addingTx || returningTx || payingInterest;

  const calculateInterest = () => {
    const rate = investor.fixedRate ?? 0;
    const principal = totalInvested;
    const annual = Math.round((rate / 100) * principal);
    const monthly = Math.round(annual / 12);
    const daily = Math.round(annual / 365);
    setCalcResult({ annual, monthly, daily });
  };

  const onSubmit = (formData: TransactionInput) => {
    setApiError(null);
    const onError = (err: any) => setApiError(err?.error || err?.message || 'Request failed');
    if (addMode === 'invest') addTx({ investorId: investor.id, data: formData }, { onError });
    else if (addMode === 'return') returnTx({ investorId: investor.id, data: formData }, { onError });
    else if (addMode === 'interest') payInterest({ investorId: investor.id, data: formData }, { onError });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background border border-border max-w-lg w-full max-h-[80vh] flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-8 pt-8 pb-4 border-b border-border flex justify-between items-start">
          <div>
            <h3 className="text-xl font-serif text-foreground">Transaction History: {investor.name}</h3>
            <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40 mt-1">
              {investor.type === 'EQUITY' ? `Equity · ${investor.siteName}` : `Fixed Rate · ${investor.fixedRate}% p.a.`}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground/40 hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>

        {/* Transactions */}
        <div className="flex-1 overflow-y-auto px-8 py-4">
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground italic text-center py-8">No transactions yet.</p>
          ) : (
            <div className="border border-border divide-y divide-border">
              <div className="grid grid-cols-3 gap-4 px-4 py-3 bg-muted/30">
                <span className="text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Date</span>
                <span className="text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Amount</span>
                <span className="text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Note</span>
              </div>
              {transactions.map((t) => (
                <div key={t.id} className="grid grid-cols-3 gap-4 px-4 py-4">
                  <span className="text-[11px] font-bold tracking-widest text-muted-foreground">{formatDate(t.createdAt)}</span>
                  <span className={cn('text-base font-sans font-bold', t.amount >= 0 ? 'text-emerald-600' : 'text-red-500')}>
                    {t.amount >= 0 ? '+' : ''}{formatINR(t.amount)}
                  </span>
                  <span className="text-xs text-muted-foreground truncate font-medium">{t.note || '—'}</span>
                </div>
              ))}
            </div>
          )}

          {/* Add Transaction Form */}
          {addMode && (
            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 border border-border p-4 flex flex-col gap-3">
              <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/40">
                {addMode === 'invest' ? 'New Investment' : addMode === 'interest' ? 'Interest Payment' : 'Return Principal'}
              </p>

              {apiError && (
                <div className="bg-red-500/10 border border-red-500/20 p-3 text-[10px] font-bold text-red-500">
                  {apiError}
                </div>
              )}

              {/* Interest Calculator for FIXED_RATE */}
              {addMode === 'interest' && investor.type === 'FIXED_RATE' && (
                <div className="border border-amber-500/20 bg-amber-500/5 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-bold tracking-widest uppercase text-amber-600">
                      Interest Calculator — {investor.fixedRate}% p.a. on {formatINR(totalInvested)}
                    </p>
                    <Button type="button" size="sm" variant="outline" onClick={calculateInterest}
                      className="h-7 rounded-none text-[9px] font-bold tracking-widest uppercase px-3 text-amber-600 border-amber-500/30 hover:bg-amber-500/10"
                    >Calculate</Button>
                  </div>
                  {calcResult && (
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      <button type="button" onClick={() => setValue('amount', calcResult.annual)}
                        className="border border-border p-2 hover:bg-amber-500/10 transition-colors text-left"
                      >
                        <p className="text-[8px] font-bold tracking-widest uppercase text-muted-foreground/40">Yearly</p>
                        <p className="text-sm font-serif text-foreground">{formatINR(calcResult.annual)}</p>
                      </button>
                      <button type="button" onClick={() => setValue('amount', calcResult.monthly)}
                        className="border border-border p-2 hover:bg-amber-500/10 transition-colors text-left"
                      >
                        <p className="text-[8px] font-bold tracking-widest uppercase text-muted-foreground/40">Monthly</p>
                        <p className="text-sm font-serif text-foreground">{formatINR(calcResult.monthly)}</p>
                      </button>
                      <button type="button" onClick={() => setValue('amount', calcResult.daily)}
                        className="border border-border p-2 hover:bg-amber-500/10 transition-colors text-left"
                      >
                        <p className="text-[8px] font-bold tracking-widest uppercase text-muted-foreground/40">Daily</p>
                        <p className="text-sm font-serif text-foreground">{formatINR(calcResult.daily)}</p>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                    <Input type="number" min={0} placeholder="Amount" className="h-10 pl-8 bg-muted border-none rounded-none text-sm" {...register('amount', { valueAsNumber: true })} />
                  </div>
                  {errors.amount && <p className="text-[10px] text-destructive mt-1">{errors.amount.message}</p>}
                </div>
                <Input placeholder="Note (optional)" className="h-10 bg-muted border-none rounded-none text-sm" {...register('note')} />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={isPending} size="sm"
                  className={cn('flex-1 h-9 rounded-none font-bold text-[9px] tracking-widest uppercase',
                    addMode === 'return' ? 'bg-red-500 hover:bg-red-600' : addMode === 'interest' ? 'bg-amber-500 hover:bg-amber-600' : ''
                  )}
                >
                  {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : addMode === 'invest' ? 'Confirm Investment' : addMode === 'interest' ? 'Pay Interest' : 'Return Principal'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setAddMode(null); reset(); setCalcResult(null); setApiError(null); }}
                  className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase px-4"
                >Cancel</Button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t border-border flex items-center justify-between">
          <div className="flex gap-8">
            <div>
              <p className="text-[11px] font-bold tracking-widest uppercase text-muted-foreground/40 mb-1">Total Invested</p>
              <p className="text-xl font-sans font-bold text-primary">{formatINR(totalInvested)}</p>
            </div>
            {investor.totalReturned > 0 && (
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-red-500/60 mb-1">Total Returned</p>
                <p className="text-xl font-sans font-bold text-red-500">{formatINR(investor.totalReturned)}</p>
              </div>
            )}
            {investor.isClosed && (
              <div className="flex items-center">
                <span className="text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50 px-3 py-1.5 bg-muted">Account Closed</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {!addMode && !investor.isClosed && (
              <>
                <Button size="sm" onClick={() => setAddMode('invest')}
                  className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5 px-4"
                >
                  <ArrowDownLeft className="w-3 h-3" /> Invest
                </Button>
                {investor.type === 'FIXED_RATE' && (
                  <Button size="sm" variant="outline" onClick={() => setAddMode('interest')}
                    className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5 px-4 text-amber-600 border-amber-500/30 hover:bg-amber-500/5"
                  >
                    <ArrowUpRight className="w-3 h-3" /> Interest
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setAddMode('return')}
                  className="h-9 rounded-none font-bold text-[9px] tracking-widest uppercase gap-1.5 px-4 text-red-500 border-red-500/30 hover:bg-red-500/5"
                >
                  <ArrowUpRight className="w-3 h-3" /> {investor.type === 'FIXED_RATE' ? 'Close Account' : 'Return'}
                </Button>
              </>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Delete Confirm ──────────────────────────────────
function DeleteConfirm({ investor, onClose }: { investor: Investor; onClose: () => void }) {
  const { mutate, isPending } = useDeleteInvestor({ onSuccess: onClose });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background border border-border p-8 max-w-sm w-full animate-in zoom-in-95 duration-200">
        <h3 className="text-lg font-serif text-foreground mb-2">Remove Investor</h3>
        <p className="text-sm text-muted-foreground mb-6">
          Remove <strong>{investor.name}</strong> and all their transaction records? Fund values will be recomputed.
        </p>
        <div className="flex gap-3">
          <Button onClick={() => mutate(investor.id)} disabled={isPending} variant="destructive"
            className="flex-1 h-11 rounded-none font-bold tracking-widest uppercase text-[10px]"
          >{isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Remove'}</Button>
          <Button onClick={onClose} variant="outline" className="h-11 rounded-none font-bold tracking-widest uppercase text-[10px] px-6">Cancel</Button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────
export default function InvestorsPage() {
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const { data, isLoading } = useInvestors(typeFilter);
  const [addOpen, setAddOpen] = useState(false);
  const [editInvestor, setEditInvestor] = useState<Investor | null>(null);
  const [deleteInvestor, setDeleteInvestor] = useState<Investor | null>(null);
  const [txInvestor, setTxInvestor] = useState<Investor | null>(null);

  const investors = data?.data?.investors ?? [];

  if (isLoading) {
    return (
      <DashboardShell>
        <div className="flex h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  const totalInvested = investors.reduce((s, i) => s + i.totalInvested, 0);

  const tabs = [
    { key: undefined, label: 'All' },
    { key: 'EQUITY', label: 'Equity (Site)' },
    { key: 'FIXED_RATE', label: 'Fixed Rate (Company)' },
  ];

  return (
    <DashboardShell>
      <div className="space-y-8 animate-in fade-in duration-700">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl sm:text-5xl font-serif text-foreground tracking-tight">Investors</h1>
            <p className="mt-2 text-base text-muted-foreground italic">
              Manage equity and fixed-rate investors across your company.
            </p>
          </div>
          <Button onClick={() => setAddOpen(true)} className="h-11 text-xs font-bold tracking-widest uppercase gap-2 px-8">
            <Plus className="w-4 h-4" /> Add Investor
          </Button>
        </div>

        {/* Type Tabs */}
        <div className="flex gap-1 border-b border-border">
          {tabs.map((t) => (
            <button key={t.label} onClick={() => setTypeFilter(t.key)}
              className={cn(
                'px-5 py-3 text-xs font-bold tracking-widest uppercase transition-colors border-b-2 -mb-px whitespace-nowrap',
                typeFilter === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >{t.label}</button>
          ))}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-10">
          <div>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-muted-foreground/40 mb-1.5">Total Capital Committed</p>
            <p className="text-3xl sm:text-4xl font-sans font-bold text-foreground tracking-tight">{formatINR(totalInvested)}</p>
          </div>
          <div className="border-l border-border pl-10">
            <p className="text-[11px] font-bold tracking-widest uppercase text-muted-foreground/40 mb-1.5">Investors</p>
            <p className="text-2xl sm:text-3xl font-sans font-bold text-foreground">{investors.length}</p>
          </div>
        </div>

        {/* Investor List */}
        {investors.length === 0 ? (
          <div className="border border-dashed border-border flex items-center justify-center py-20">
            <p className="text-sm text-muted-foreground italic">No investors found.</p>
          </div>
        ) : (
          <div className="border border-border divide-y divide-border">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-muted/30">
              <div className="col-span-3 text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Investor Detail</div>
              <div className="col-span-2 text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Type / Rate</div>
              <div className="col-span-2 text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Site</div>
              <div className="col-span-2 text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50">Total Invested</div>
              <div className="col-span-3 text-[11px] font-bold tracking-widest uppercase text-muted-foreground/50 text-right">Actions</div>
            </div>

            {investors.map((inv) => (
              <div key={inv.id} className="grid grid-cols-12 gap-4 px-6 py-4 hover:bg-muted/20 transition-colors items-center group">
                {/* Avatar + Name */}
                <div className="col-span-3 flex items-center gap-3">
                  <div className={cn('w-10 h-10 flex items-center justify-center text-white text-[11px] font-bold tracking-widest shrink-0', avatarColor(inv.name))}>
                    {initials(inv.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-base tracking-tight text-foreground truncate">{inv.name}</p>
                    {inv.phone && (
                      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1">
                        <Phone className="w-3 h-3" /> {inv.phone}
                      </span>
                    )}
                  </div>
                </div>

                {/* Type */}
                <div className="col-span-2 flex items-center gap-2">
                  <span className={cn(
                    'inline-block px-3 py-1.5 text-[11px] font-bold tracking-widest uppercase border',
                    inv.type === 'EQUITY' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  )}>
                    {inv.type === 'EQUITY' ? `${inv.equityPercentage ?? 0}%` : `${inv.fixedRate ?? 0}% p.a.`}
                  </span>
                  {inv.isClosed && (
                    <span className="px-2.5 py-1 bg-muted text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Closed</span>
                  )}
                </div>

                {/* Site */}
                <div className="col-span-2 text-base text-muted-foreground truncate font-medium">
                  {inv.siteName ?? '—'}
                </div>

                {/* Total Invested */}
                <div className="col-span-2">
                  <p className="font-sans font-bold text-base lg:text-lg tracking-tight text-foreground">{formatINR(inv.totalInvested)}</p>
                  <p className="text-[11px] font-bold text-muted-foreground/40 uppercase tracking-widest mt-0.5">Invested</p>
                  {inv.totalReturned > 0 && (
                    <p className="text-[11px] font-bold text-red-500 uppercase tracking-widest mt-1">Returned: {formatINR(inv.totalReturned)}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="col-span-3 flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setTxInvestor(inv)}
                    className="h-8 text-[9px] font-bold tracking-widest uppercase gap-1 text-primary hover:text-primary"
                  >
                    <Eye className="w-3 h-3" /> Transactions
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setEditInvestor(inv)}
                    className="h-8 w-8 text-muted-foreground hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                  ><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteInvestor(inv)}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  ><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {addOpen && <Panel title="Add Investor" subtitle="New Registration" onClose={() => setAddOpen(false)}><AddInvestorForm onClose={() => setAddOpen(false)} /></Panel>}
      {editInvestor && <Panel title="Update Investor" subtitle={`Ref: ${editInvestor.id.slice(-8).toUpperCase()}`} onClose={() => setEditInvestor(null)}><UpdateInvestorForm investor={editInvestor} onClose={() => setEditInvestor(null)} /></Panel>}
      {txInvestor && <TransactionModal investor={txInvestor} onClose={() => setTxInvestor(null)} />}
      {deleteInvestor && <DeleteConfirm investor={deleteInvestor} onClose={() => setDeleteInvestor(null)} />}
    </DashboardShell>
  );
}
