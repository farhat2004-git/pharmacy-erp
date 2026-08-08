import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AlertTriangle, Clock, IndianRupee, PackageX, ShoppingBag, RefreshCw, type LucideIcon } from "lucide-react";

interface Summary {
  revenueToday: number;
  salesCountToday: number;
  lowStockCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  pendingRefillsCount: number;
  recentSales: any[];
  lowStockMedicines: any[];
}

function Kpi({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  tone: "default" | "warning" | "destructive" | "success";
}) {
  const toneBg: Record<string, string> = {
    default: "bg-primary/10 text-primary",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
    success: "bg-success/10 text-success",
  };
  return (
    <Card>
      <CardContent className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${toneBg[tone]}`}>
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { data: summary, isLoading } = useQuery<Summary>({
    queryKey: ["dashboard-summary"],
    queryFn: async () => (await api.get("/dashboard/summary")).data.data,
  });

  const { data: series } = useQuery<{ date: string; revenue: number }[]>({
    queryKey: ["dashboard-sales-overview"],
    queryFn: async () => (await api.get("/dashboard/sales-overview?days=14")).data.data,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of today's pharmacy operations</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Kpi icon={IndianRupee} label="Revenue Today" value={formatCurrency(summary?.revenueToday ?? 0)} tone="success" />
        <Kpi icon={ShoppingBag} label="Sales Today" value={summary?.salesCountToday ?? 0} tone="default" />
        <Kpi icon={PackageX} label="Low Stock" value={summary?.lowStockCount ?? 0} tone="warning" />
        <Kpi icon={Clock} label="Expiring Soon" value={summary?.expiringSoonCount ?? 0} tone="warning" />
        <Kpi icon={AlertTriangle} label="Expired Medicines" value={summary?.expiredCount ?? 0} tone="destructive" />
        <Kpi icon={RefreshCw} label="Pending Refills" value={summary?.pendingRefillsCount ?? 0} tone="default" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales Overview (last 14 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={series ?? []}>
              <defs>
                <linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(174 62% 26%)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="hsl(174 62% 26%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(214 15% 89%)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Area type="monotone" dataKey="revenue" stroke="hsl(174 62% 26%)" fill="url(#revenue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Sales</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left font-medium px-5 py-2">Invoice</th>
                  <th className="text-left font-medium px-5 py-2">Customer</th>
                  <th className="text-right font-medium px-5 py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {summary?.recentSales?.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-2.5 font-medium">{s.invoiceNumber}</td>
                    <td className="px-5 py-2.5 text-muted-foreground">{s.customer?.name ?? "Walk-in"}</td>
                    <td className="px-5 py-2.5 text-right">{formatCurrency(Number(s.total))}</td>
                  </tr>
                ))}
                {!summary?.recentSales?.length && (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">
                      No sales yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Low Stock Medicines</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left font-medium px-5 py-2">Medicine</th>
                  <th className="text-right font-medium px-5 py-2">Stock</th>
                  <th className="text-right font-medium px-5 py-2">Reorder Level</th>
                </tr>
              </thead>
              <tbody>
                {summary?.lowStockMedicines?.map((m) => (
                  <tr key={m.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-2.5 font-medium">{m.name}</td>
                    <td className="px-5 py-2.5 text-right">
                      <Badge tone={m.totalStock === 0 ? "destructive" : "warning"}>{m.totalStock}</Badge>
                    </td>
                    <td className="px-5 py-2.5 text-right text-muted-foreground">{m.reorderLevel}</td>
                  </tr>
                ))}
                {!summary?.lowStockMedicines?.length && (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">
                      All stock levels healthy
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// re-export for date formatting use elsewhere if needed
export { formatDate };
