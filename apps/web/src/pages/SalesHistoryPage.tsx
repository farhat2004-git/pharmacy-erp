import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/utils";

export function SalesHistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["sales-history"],
    queryFn: async () => (await api.get("/sales")).data.data,
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Sales History</h1>
        <p className="text-sm text-muted-foreground">All completed sales & invoices</p>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Invoice</th>
                <th className="text-left font-medium px-5 py-2.5">Date</th>
                <th className="text-left font-medium px-5 py-2.5">Customer</th>
                <th className="text-left font-medium px-5 py-2.5">Cashier</th>
                <th className="text-left font-medium px-5 py-2.5">Payment</th>
                <th className="text-right font-medium px-5 py-2.5">Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((s: any) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{s.invoiceNumber}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{formatDate(s.saleDate)}</td>
                  <td className="px-5 py-2.5">{s.customer?.name ?? "Walk-in"}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{s.cashier?.name}</td>
                  <td className="px-5 py-2.5"><Badge tone="muted">{s.paymentMethod}</Badge></td>
                  <td className="px-5 py-2.5 text-right font-medium">{formatCurrency(Number(s.total))}</td>
                </tr>
              ))}
              {!isLoading && !data?.length && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No sales recorded yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
