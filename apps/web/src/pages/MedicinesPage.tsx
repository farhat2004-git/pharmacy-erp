import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { Plus, Search, X } from "lucide-react";
import { toast } from "sonner";

export function MedicinesPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["medicines", search],
    queryFn: async () => (await api.get(`/medicines?search=${encodeURIComponent(search)}`)).data.data,
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/medicines/categories")).data.data,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/medicines", payload)).data,
    onSuccess: () => {
      toast.success("Medicine created");
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      setShowForm(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message ?? "Failed to create medicine"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    createMutation.mutate({
      name: form.get("name"),
      genericName: form.get("genericName") || undefined,
      categoryId: form.get("categoryId") || undefined,
      manufacturer: form.get("manufacturer") || undefined,
      dosageForm: form.get("dosageForm") || undefined,
      strength: form.get("strength") || undefined,
      unit: form.get("unit") || undefined,
      reorderLevel: form.get("reorderLevel") ? Number(form.get("reorderLevel")) : undefined,
      prescriptionRequired: form.get("prescriptionRequired") === "on",
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Medicines</h1>
          <p className="text-sm text-muted-foreground">Manage your medicine catalog</p>
        </div>
        {can("medicines:write") && (
          <Button onClick={() => setShowForm((s) => !s)}>
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close" : "Add Medicine"}
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input name="name" placeholder="Medicine name *" required />
              <Input name="genericName" placeholder="Generic name" />
              <select name="categoryId" className="h-9 rounded-md border border-border bg-background px-3 text-sm">
                <option value="">Category</option>
                {categories?.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Input name="manufacturer" placeholder="Manufacturer" />
              <Input name="dosageForm" placeholder="Dosage form (Tablet, Syrup...)" />
              <Input name="strength" placeholder="Strength (e.g. 500mg)" />
              <Input name="unit" placeholder="Unit (tablet, ml...)" />
              <Input name="reorderLevel" type="number" placeholder="Reorder level" defaultValue={10} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="prescriptionRequired" /> Requires prescription
              </label>
              <div className="md:col-span-3">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save Medicine"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-2.5 text-muted-foreground" size={16} />
            <Input
              className="pl-8"
              placeholder="Search by name, generic name, barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Name</th>
                <th className="text-left font-medium px-5 py-2.5">Category</th>
                <th className="text-left font-medium px-5 py-2.5">Form</th>
                <th className="text-right font-medium px-5 py-2.5">Stock</th>
                <th className="text-center font-medium px-5 py-2.5">Rx Required</th>
                <th className="text-center font-medium px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-5 py-3">
                      <Skeleton className="h-5 w-full" />
                    </td>
                  </tr>
                ))}
              {!isLoading &&
                data?.map((m: any) => (
                  <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-2.5 font-medium">
                      {m.name}
                      {m.strength && <span className="text-muted-foreground"> · {m.strength}</span>}
                    </td>
                    <td className="px-5 py-2.5 text-muted-foreground">{m.category?.name ?? "—"}</td>
                    <td className="px-5 py-2.5 text-muted-foreground">{m.dosageForm ?? "—"}</td>
                    <td className="px-5 py-2.5 text-right">
                      <Badge tone={m.totalStock === 0 ? "destructive" : m.totalStock <= m.reorderLevel ? "warning" : "success"}>
                        {m.totalStock}
                      </Badge>
                    </td>
                    <td className="px-5 py-2.5 text-center">{m.prescriptionRequired ? "Yes" : "No"}</td>
                    <td className="px-5 py-2.5 text-center">
                      <Badge tone={m.isActive ? "success" : "muted"}>{m.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                  </tr>
                ))}
              {!isLoading && !data?.length && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                    No medicines found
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
