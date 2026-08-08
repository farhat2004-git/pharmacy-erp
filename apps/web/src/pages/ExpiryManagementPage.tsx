import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate, formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

const BUCKETS = [
  { key: "expired", label: "Expired", tone: "destructive" as const },
  { key: "critical", label: "Critical (≤30d)", tone: "destructive" as const },
  { key: "warning", label: "Warning (≤90d)", tone: "warning" as const },
  { key: "safe", label: "Safe (>90d)", tone: "success" as const },
];

export function ExpiryManagementPage() {
  const [activeBucket, setActiveBucket] = useState("expired");

  const { data, isLoading } = useQuery({
    queryKey: ["inventory-expiry"],
    queryFn: async () => (await api.get("/inventory/expiry")).data.data,
  });

  const rows = data?.[activeBucket] ?? [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Expiry Management</h1>
        <p className="text-sm text-muted-foreground">
          Track medicines by expiry risk. Expired stock cannot be sold.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {BUCKETS.map((b) => (
          <button key={b.key} onClick={() => setActiveBucket(b.key)} className="text-left">
            <Card
              className={cn(
                "cursor-pointer transition-shadow hover:shadow-md",
                activeBucket === b.key && "ring-2 ring-primary"
              )}
            >
              <CardContent>
                <p className="text-xs text-muted-foreground">{b.label}</p>
                {isLoading ? (
                  <Skeleton className="h-7 w-10 mt-1" />
                ) : (
                  <p className="text-2xl font-semibold mt-1">{data?.counts?.[b.key] ?? 0}</p>
                )}
              </CardContent>
            </Card>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{BUCKETS.find((b) => b.key === activeBucket)?.label} batches</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Medicine</th>
                <th className="text-left font-medium px-5 py-2.5">Batch #</th>
                <th className="text-left font-medium px-5 py-2.5">Supplier</th>
                <th className="text-left font-medium px-5 py-2.5">Expiry Date</th>
                <th className="text-right font-medium px-5 py-2.5">Qty Remaining</th>
                <th className="text-right font-medium px-5 py-2.5">Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b: any) => (
                <tr key={b.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{b.medicine?.name}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{b.batchNumber}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{b.supplier?.name ?? "—"}</td>
                  <td className="px-5 py-2.5">
                    <Badge tone={BUCKETS.find((x) => x.key === activeBucket)?.tone}>
                      {formatDate(b.expiryDate)}
                    </Badge>
                  </td>
                  <td className="px-5 py-2.5 text-right">{b.remainingQuantity}</td>
                  <td className="px-5 py-2.5 text-right">
                    {formatCurrency(b.remainingQuantity * Number(b.sellingPrice))}
                  </td>
                </tr>
              ))}
              {!rows.length && !isLoading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                    No batches in this category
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
