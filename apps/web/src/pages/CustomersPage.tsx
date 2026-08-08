import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Plus, X, Search } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export function CustomersPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["customers", search],
    queryFn: async () => (await api.get(`/customers?search=${encodeURIComponent(search)}`)).data.data,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: any) => (await api.post("/customers", payload)).data,
    onSuccess: () => {
      toast.success("Customer added");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setShowForm(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message ?? "Failed to add customer"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    createMutation.mutate({
      name: form.get("name"),
      phone: form.get("phone"),
      email: form.get("email") || undefined,
      address: form.get("address") || undefined,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Customers</h1>
          <p className="text-sm text-muted-foreground">Manage customer profiles</p>
        </div>
        {can("customers:write") && (
          <Button onClick={() => setShowForm((s) => !s)}>
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close" : "Add Customer"}
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Input name="name" placeholder="Full name *" required />
              <Input name="phone" placeholder="Phone *" required />
              <Input name="email" placeholder="Email" type="email" />
              <Input name="address" placeholder="Address" />
              <div className="md:col-span-4">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save Customer"}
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
            <Input className="pl-8" placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Name</th>
                <th className="text-left font-medium px-5 py-2.5">Phone</th>
                <th className="text-left font-medium px-5 py-2.5">Email</th>
                <th className="text-left font-medium px-5 py-2.5">Customer ID</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((c: any) => (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{c.name}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{c.phone}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{c.email ?? "—"}</td>
                  <td className="px-5 py-2.5 text-xs text-muted-foreground font-mono">{c.id}</td>
                </tr>
              ))}
              {!isLoading && !data?.length && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No customers yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
