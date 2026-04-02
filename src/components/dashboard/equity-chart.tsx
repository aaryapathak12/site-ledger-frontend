"use client"

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { cn } from "@/lib/utils"
import { Partner } from "@/schemas/company.schema"

const COLORS = [
  "var(--primary)",
  "oklch(0.6 0.2 215)",
  "oklch(0.7 0.15 45)",
  "oklch(0.55 0.18 300)",
  "oklch(0.65 0.2 160)",
  "oklch(0.6 0.18 20)",
]

interface EquityChartProps {
  partners: Partner[]
}

export function EquityChart({ partners }: EquityChartProps) {
  const totalStake = partners.reduce((s, p) => s + p.stakePercentage, 0)
  const available = Math.max(0, 100 - totalStake)

  const data = [
    ...partners.map((p, i) => ({
      name: p.name.toUpperCase(),
      value: p.stakePercentage,
      color: COLORS[i % COLORS.length],
    })),
    { name: "AVAILABLE EQUITY", value: available, color: "var(--muted)" },
  ]

  return (
    <div className="bg-card border border-border p-8 flex flex-col gap-8 shadow-sm h-full">
      <h3 className="text-2xl font-serif text-foreground tracking-tight text-center">Equity Distribution</h3>

      <div className="h-64 relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={70}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
              animationBegin={0}
              animationDuration={1500}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--background)",
                border: "1px solid var(--border)",
                borderRadius: "0px",
                fontSize: "10px",
                fontWeight: "bold",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: "var(--foreground)",
              }}
              itemStyle={{ color: "var(--foreground)" }}
              formatter={(value: number) => [`${value}%`, ""]}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[10px] tracking-[0.2em] font-bold text-muted-foreground uppercase">Distributed</span>
          <span className="text-4xl font-sans font-bold text-foreground leading-tight">{totalStake}%</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-4">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between group">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 shrink-0" style={{ backgroundColor: item.color }} />
              <span className={cn(
                "text-[9px] tracking-widest font-bold uppercase transition-all duration-300",
                item.name === "AVAILABLE EQUITY" ? "text-muted-foreground/30" : "text-muted-foreground group-hover:text-foreground"
              )}>
                {item.name}
              </span>
            </div>
            <span className={cn(
              "text-[9px] tracking-widest font-bold uppercase transition-all duration-300",
              item.name === "AVAILABLE EQUITY" ? "text-muted-foreground/30" : "text-muted-foreground group-hover:text-primary"
            )}>
              {item.value.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
