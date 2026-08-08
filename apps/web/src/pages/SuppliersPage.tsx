import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export function SuppliersPage() {
  const { can } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get("/suppliers")).data.data,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/suppliers", payload)).data,
    onSuccess: () => {
      toast.success("Supplier added");
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      setShowForm(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message ?? "Failed to add supplier"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    createMutation.mutate({
      name: form.get("name"),
      companyName: form.get("companyName") || undefined,
      phone: form.get("phone") || undefined,
      email: form.get("email") || undefined,
      taxNumber: form.get("taxNumber") || undefined,
      paymentTerms: form.get("paymentTerms") || undefined,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Suppliers</h1>
          <p className="text-sm text-muted-foreground">Manage your medicine suppliers</p>
        </div>
        {can("suppliers:write") && (
          <Button onClick={() => setShowForm((s) => !s)}>
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close" : "Add Supplier"}
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input name="name" placeholder="Contact name *" required />
              <Input name="companyName" placeholder="Company name" />
              <Input name="phone" placeholder="Phone" />
              <Input name="email" placeholder="Email" type="email" />
              <Input name="taxNumber" placeholder="GST / Tax number" />
              <Input name="paymentTerms" placeholder="Payment terms (e.g. Net 30)" />
              <div className="md:col-span-3">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save Supplier"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Name</th>
                <th className="text-left font-medium px-5 py-2.5">Company</th>
                <th className="text-left font-medium px-5 py-2.5">Contact</th>
                <th className="text-left font-medium px-5 py-2.5">Payment Terms</th>
                <th className="text-center font-medium px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((s: any) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{s.name}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{s.companyName ?? "—"}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{s.phone ?? s.email ?? "—"}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{s.paymentTerms ?? "—"}</td>
                  <td className="px-5 py-2.5 text-center">
                    <Badge tone={s.status === "ACTIVE" ? "success" : "muted"}>{s.status}</Badge>
                  </td>
                </tr>
              ))}
              {!isLoading && !data?.length && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">No suppliers yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
