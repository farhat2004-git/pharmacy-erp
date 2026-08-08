import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { PlayCircle } from "lucide-react";

const STATUS_TONE: Record<string, "default" | "warning" | "destructive" | "success" | "muted"> = {
  UPCOMING: "default",
  DUE: "warning",
  OVERDUE: "destructive",
  COMPLETED: "success",
  CANCELLED: "muted",
};

export function RefillsPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["refills"],
    queryFn: async () => (await api.get("/refills")).data.data,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      (await api.patch(`/refills/${id}`, { status })).data,
    onSuccess: () => {
      toast.success("Refill updated");
      queryClient.invalidateQueries({ queryKey: ["refills"] });
    },
  });

  const sweepMutation = useMutation({
    mutationFn: async () => (await api.post("/refills/run-reminder-sweep")).data,
    onSuccess: (res) => {
      toast.success(`Sweep complete: ${res.data.dispatched} reminder(s) sent`);
      queryClient.invalidateQueries({ queryKey: ["refills"] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Refill Tracking</h1>
          <p className="text-sm text-muted-foreground">
            Estimated refill dates are calculated from quantity purchased ÷ daily dosage
          </p>
        </div>
        {can("refills:write") && (
          <Button variant="outline" onClick={() => sweepMutation.mutate()} disabled={sweepMutation.isPending}>
            <PlayCircle size={15} /> Run Reminder Sweep Now
          </Button>
        )}
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Customer</th>
                <th className="text-left font-medium px-5 py-2.5">Medicine</th>
                <th className="text-left font-medium px-5 py-2.5">Purchased</th>
                <th className="text-left font-medium px-5 py-2.5">Supply (days)</th>
                <th className="text-left font-medium px-5 py-2.5">Est. Refill Date</th>
                <th className="text-center font-medium px-5 py-2.5">Status</th>
                <th className="text-right font-medium px-5 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((r: any) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 font-medium">{r.customer?.name}</td>
                  <td className="px-5 py-2.5">{r.medicine?.name}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{formatDate(r.purchaseDate)}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{r.estimatedSupplyDays}</td>
                  <td className="px-5 py-2.5">{formatDate(r.manualOverrideDate ?? r.estimatedRefillDate)}</td>
                  <td className="px-5 py-2.5 text-center">
                    <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                  </td>
                  <td className="px-5 py-2.5 text-right space-x-1">
                    {can("refills:write") && r.status !== "COMPLETED" && r.status !== "CANCELLED" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateMutation.mutate({ id: r.id, status: "COMPLETED" })}
                        >
                          Mark Refilled
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => updateMutation.mutate({ id: r.id, status: "CANCELLED" })}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {!isLoading && !data?.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                    No refills tracked yet — refills are created automatically when a customer sale includes dosage info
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
