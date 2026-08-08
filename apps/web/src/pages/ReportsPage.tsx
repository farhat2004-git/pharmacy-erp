import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export function ReportsPage() {
  const { data: sales } = useQuery({
    queryKey: ["report-sales"],
    queryFn: async () => (await api.get("/reports/sales")).data.data,
  });
  const { data: purchases } = useQuery({
    queryKey: ["report-purchases"],
    queryFn: async () => (await api.get("/reports/purchases")).data.data,
  });
  const { data: inventory } = useQuery({
    queryKey: ["report-inventory"],
    queryFn: async () => (await api.get("/reports/inventory")).data.data,
  });
  const { data: refills } = useQuery({
    queryKey: ["report-refills"],
    queryFn: async () => (await api.get("/reports/refills")).data.data,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">Sales, purchases, inventory and refill analytics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Sales Report</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Total revenue</p><p className="text-lg font-semibold">{formatCurrency(sales?.totalRevenue ?? 0)}</p></div>
              <div><p className="text-muted-foreground">Transactions</p><p className="text-lg font-semibold">{sales?.transactionCount ?? 0}</p></div>
            </div>
            <p className="text-sm font-medium">Top medicines by quantity sold</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sales?.topMedicines ?? []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(214 15% 89%)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="qty" fill="hsl(174 62% 26%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Purchase Report</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Total spend</p><p className="text-lg font-semibold">{formatCurrency(purchases?.totalSpend ?? 0)}</p></div>
              <div><p className="text-muted-foreground">Purchase orders</p><p className="text-lg font-semibold">{purchases?.purchaseCount ?? 0}</p></div>
            </div>
            <p className="text-sm font-medium">Spend by supplier</p>
            <div className="space-y-1.5">
              {purchases?.bySupplier?.map((s: any) => (
                <div key={s.name} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{s.name}</span>
                  <span className="font-medium">{formatCurrency(s.total)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Inventory Report</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-muted-foreground">Total inventory value</p><p className="text-lg font-semibold">{formatCurrency(inventory?.totalInventoryValue ?? 0)}</p></div>
            <div><p className="text-muted-foreground">Low stock items</p><p className="text-lg font-semibold">{inventory?.lowStockCount ?? 0}</p></div>
            <div><p className="text-muted-foreground">Out of stock</p><p className="text-lg font-semibold">{inventory?.outOfStockCount ?? 0}</p></div>
            <div><p className="text-muted-foreground">Expiring soon / expired</p><p className="text-lg font-semibold">{inventory?.expiringSoon ?? 0} / {inventory?.expired ?? 0}</p></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Refill Report</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-muted-foreground">Upcoming</p><p className="text-lg font-semibold">{refills?.upcoming ?? 0}</p></div>
            <div><p className="text-muted-foreground">Overdue</p><p className="text-lg font-semibold">{refills?.overdue ?? 0}</p></div>
            <div><p className="text-muted-foreground">Completed</p><p className="text-lg font-semibold">{refills?.completed ?? 0}</p></div>
            <div><p className="text-muted-foreground">Notification success rate</p><p className="text-lg font-semibold">{refills?.notificationSuccessRate ?? 0}%</p></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
