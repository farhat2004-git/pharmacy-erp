import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Search, Trash2, ShoppingCart } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface CartLine {
  medicineId: string;
  name: string;
  price: number;
  quantity: number;
  prescriptionRequired: boolean;
  dosagePerDay?: number;
  frequencyLabel?: string;
}

export function NewSalePage() {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState<string>("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: medicines } = useQuery({
    queryKey: ["pos-medicines", search],
    queryFn: async () => (await api.get(`/medicines?search=${encodeURIComponent(search)}&pageSize=8`)).data.data,
    enabled: search.length > 0,
  });

  const { data: customers } = useQuery({
    queryKey: ["pos-customers", customerSearch],
    queryFn: async () => (await api.get(`/customers?search=${encodeURIComponent(customerSearch)}`)).data.data,
    enabled: customerSearch.length > 0,
  });

  function addToCart(m: any) {
    if (m.totalStock <= 0) {
      toast.error(`${m.name} is out of stock`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.medicineId === m.id);
      if (existing) {
        return prev.map((l) => (l.medicineId === m.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      const batch = m.batches?.slice().sort((a: any, b: any) => a.expiryDate.localeCompare(b.expiryDate))[0];
      return [
        ...prev,
        {
          medicineId: m.id,
          name: m.name,
          price: Number(batch?.sellingPrice ?? 0),
          quantity: 1,
          prescriptionRequired: m.prescriptionRequired,
        },
      ];
    });
    setSearch("");
  }

  function updateQty(medicineId: string, quantity: number) {
    setCart((prev) => prev.map((l) => (l.medicineId === medicineId ? { ...l, quantity: Math.max(1, quantity) } : l)));
  }

  function updateDosage(medicineId: string, dosagePerDay: number) {
    setCart((prev) =>
      prev.map((l) =>
        l.medicineId === medicineId
          ? { ...l, dosagePerDay, frequencyLabel: `${dosagePerDay} unit(s)/day` }
          : l
      )
    );
  }

  function removeFromCart(medicineId: string) {
    setCart((prev) => prev.filter((l) => l.medicineId !== medicineId));
  }

  const subtotal = cart.reduce((s, l) => s + l.price * l.quantity, 0);
  const requiresPrescription = cart.some((l) => l.prescriptionRequired);

  const saleMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post("/sales", {
          customerId: customerId || undefined,
          items: cart.map((l) => ({
            medicineId: l.medicineId,
            quantity: l.quantity,
            dosagePerDay: l.dosagePerDay,
            frequencyLabel: l.frequencyLabel,
          })),
          paymentMethod,
        })
      ).data,
    onSuccess: (res) => {
      toast.success(`Sale completed — invoice ${res.data.invoiceNumber}`);
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      setCart([]);
      navigate("/sales");
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message ?? "Sale failed"),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold flex items-center gap-2">
          <ShoppingCart size={18} /> New Sale (POS)
        </h1>
        <p className="text-sm text-muted-foreground">
          Stock is allocated automatically using FEFO (earliest-expiring batch first).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 text-muted-foreground" size={16} />
                <Input
                  className="pl-8"
                  placeholder="Search medicine by name or barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              {medicines?.length > 0 && (
                <div className="mt-2 border border-border rounded-md divide-y divide-border max-h-64 overflow-y-auto">
                  {medicines.map((m: any) => (
                    <button
                      key={m.id}
                      onClick={() => addToCart(m)}
                      className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-muted text-left"
                    >
                      <span>
                        {m.name} {m.prescriptionRequired && <span className="text-warning text-xs">(Rx)</span>}
                      </span>
                      <span className="text-muted-foreground">Stock: {m.totalStock}</span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cart ({cart.length})</CardTitle>
            </CardHeader>
            <div className="divide-y divide-border">
              {cart.map((l) => (
                <div key={l.medicineId} className="px-5 py-3 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{l.name}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(l.price)} / unit</p>
                    {l.medicineId && (
                      <div className="mt-1 flex items-center gap-2">
                        <label className="text-xs text-muted-foreground">Dosage/day (for refill tracking):</label>
                        <Input
                          type="number"
                          className="h-7 w-20"
                          placeholder="e.g. 1"
                          onChange={(e) => updateDosage(l.medicineId, Number(e.target.value))}
                        />
                      </div>
                    )}
                  </div>
                  <Input
                    type="number"
                    className="w-16 h-8"
                    value={l.quantity}
                    onChange={(e) => updateQty(l.medicineId, Number(e.target.value))}
                  />
                  <p className="w-24 text-right text-sm font-medium">{formatCurrency(l.price * l.quantity)}</p>
                  <Button variant="ghost" size="icon" onClick={() => removeFromCart(l.medicineId)}>
                    <Trash2 size={15} className="text-destructive" />
                  </Button>
                </div>
              ))}
              {!cart.length && <p className="px-5 py-8 text-center text-sm text-muted-foreground">Cart is empty</p>}
            </div>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Checkout</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-sm font-medium">Customer (optional)</label>
              <Input
                className="mt-1"
                placeholder="Search customer by name/phone..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
              {customers?.length > 0 && (
                <div className="mt-1 border border-border rounded-md divide-y divide-border max-h-32 overflow-y-auto">
                  {customers.map((c: any) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setCustomerId(c.id);
                        setCustomerSearch(`${c.name} (${c.phone})`);
                      }}
                      className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted"
                    >
                      {c.name} · {c.phone}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {requiresPrescription && (
              <p className="text-xs text-warning bg-warning/10 rounded-md p-2">
                One or more items require a prescription. Ensure the prescription is on file before completing this
                sale.
              </p>
            )}

            <div>
              <label className="text-sm font-medium">Payment method</label>
              <select
                className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="UPI">UPI</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="border-t border-border pt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base">
                <span>Total</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
            </div>

            <Button
              className="w-full"
              size="lg"
              disabled={!cart.length || saleMutation.isPending}
              onClick={() => saleMutation.mutate()}
            >
              {saleMutation.isPending ? "Processing..." : "Complete Sale"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
