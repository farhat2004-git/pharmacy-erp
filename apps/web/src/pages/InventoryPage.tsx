import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatCurrency } from "@/lib/utils";

export function InventoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["inventory-batches"],
    queryFn: async () => (await api.get("/inventory")).data.data,
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Inventory & Stock</h1>
        <p className="text-sm text-muted-foreground">All medicine batches, sorted by expiry (FEFO order)</p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Medicine</th>
                <th className="text-left font-medium px-5 py-2.5">Batch #</th>
                <th className="text-left font-medium px-5 py-2.5">Supplier</th>
                <th className="text-left font-medium px-5 py-2.5">Expiry</th>
                <th className="text-right font-medium px-5 py-2.5">Purchase Price</th>
                <th className="text-right font-medium px-5 py-2.5">Selling Price</th>
                <th className="text-right font-medium px-5 py-2.5">Remaining / Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((b: any) => (
                <tr key={b.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{b.medicine?.name}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{b.batchNumber}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{b.supplier?.name ?? "—"}</td>
                  <td className="px-5 py-2.5">{formatDate(b.expiryDate)}</td>
                  <td className="px-5 py-2.5 text-right">{formatCurrency(Number(b.purchasePrice))}</td>
                  <td className="px-5 py-2.5 text-right">{formatCurrency(Number(b.sellingPrice))}</td>
                  <td className="px-5 py-2.5 text-right">
                    <Badge tone={b.remainingQuantity === 0 ? "destructive" : "muted"}>
                      {b.remainingQuantity} / {b.quantity}
                    </Badge>
                  </td>
                </tr>
              ))}
              {!isLoading && !data?.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                    No batches yet — record a purchase to add stock
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
