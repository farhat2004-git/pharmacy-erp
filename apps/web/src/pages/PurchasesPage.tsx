import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Plus, X, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

interface PurchaseLine {
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
}

export function PurchasesPage() {
  const { can } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const queryClient = useQueryClient();

  const { data: purchases, isLoading } = useQuery({
    queryKey: ["purchases"],
    queryFn: async () => (await api.get("/purchases")).data.data,
  });

  const { data: suppliers } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get("/suppliers")).data.data,
  });

  const { data: medicines } = useQuery({
    queryKey: ["medicines-all"],
    queryFn: async () => (await api.get("/medicines?pageSize=100")).data.data,
  });

  function addLine() {
    if (!medicines?.length) return;
    setLines((prev) => [
      ...prev,
      {
        medicineId: medicines[0].id,
        medicineName: medicines[0].name,
        batchNumber: `B-${Date.now().toString(36).toUpperCase()}`,
        expiryDate: "",
        purchasePrice: 0,
        sellingPrice: 0,
        quantity: 1,
      },
    ]);
  }

  function updateLine(index: number, patch: Partial<PurchaseLine>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function removeLine(index: number) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  const createMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post("/purchases", {
          supplierId,
          items: lines.map((l) => ({
            medicineId: l.medicineId,
            batchNumber: l.batchNumber,
            expiryDate: l.expiryDate,
            purchasePrice: l.purchasePrice,
            sellingPrice: l.sellingPrice,
            quantity: l.quantity,
          })),
        })
      ).data,
    onSuccess: () => {
      toast.success("Purchase recorded — stock updated");
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-batches"] });
      setLines([]);
      setShowForm(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message ?? "Failed to record purchase"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Purchases</h1>
          <p className="text-sm text-muted-foreground">Record supplier purchases — creates batches and increases stock</p>
        </div>
        {can("purchases:write") && (
          <Button onClick={() => setShowForm((s) => !s)}>
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close" : "New Purchase"}
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Purchase</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <select
              className="h-9 w-full max-w-sm rounded-md border border-border bg-background px-3 text-sm"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">Select supplier *</option>
              {suppliers?.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="space-y-2">
              {lines.map((line, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    className="col-span-3 h-9 rounded-md border border-border bg-background px-2 text-sm"
                    value={line.medicineId}
                    onChange={(e) => {
                      const med = medicines.find((m: any) => m.id === e.target.value);
                      updateLine(i, { medicineId: e.target.value, medicineName: med?.name ?? "" });
                    }}
                  >
                    {medicines?.map((m: any) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <Input
                    className="col-span-2"
                    placeholder="Batch #"
                    value={line.batchNumber}
                    onChange={(e) => updateLine(i, { batchNumber: e.target.value })}
                  />
                  <Input
                    className="col-span-2"
                    type="date"
                    value={line.expiryDate}
                    onChange={(e) => updateLine(i, { expiryDate: e.target.value })}
                  />
                  <Input
                    className="col-span-1"
                    type="number"
                    placeholder="Cost"
                    value={line.purchasePrice || ""}
                    onChange={(e) => updateLine(i, { purchasePrice: Number(e.target.value) })}
                  />
                  <Input
                    className="col-span-1"
                    type="number"
                    placeholder="Sell"
                    value={line.sellingPrice || ""}
                    onChange={(e) => updateLine(i, { sellingPrice: Number(e.target.value) })}
                  />
                  <Input
                    className="col-span-2"
                    type="number"
                    placeholder="Qty"
                    value={line.quantity}
                    onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                  />
                  <Button variant="ghost" size="icon" className="col-span-1" onClick={() => removeLine(i)}>
                    <Trash2 size={15} className="text-destructive" />
                  </Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addLine}>
                <Plus size={14} /> Add Item
              </Button>
            </div>

            <Button
              disabled={!supplierId || !lines.length || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? "Recording..." : "Record Purchase"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Purchase #</th>
                <th className="text-left font-medium px-5 py-2.5">Supplier</th>
                <th className="text-left font-medium px-5 py-2.5">Date</th>
                <th className="text-right font-medium px-5 py-2.5">Total</th>
              </tr>
            </thead>
            <tbody>
              {purchases?.map((p: any) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{p.purchaseNumber}</td>
                  <td className="px-5 py-2.5">{p.supplier?.name}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{formatDate(p.purchaseDate)}</td>
                  <td className="px-5 py-2.5 text-right">{formatCurrency(Number(p.total))}</td>
                </tr>
              ))}
              {!isLoading && !purchases?.length && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No purchases recorded yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
