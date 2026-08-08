import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";

export function NotificationsPage() {
  const { user } = useAuth();
  const [customerId, setCustomerId] = useState("");
  const queryClient = useQueryClient();
  const isStaff = user?.role !== "CUSTOMER";

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", customerId],
    queryFn: async () =>
      (await api.get(`/notifications${customerId ? `?customerId=${customerId}` : ""}`)).data.data,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => (await api.patch(`/notifications/${id}/read`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => (await api.patch("/notifications/mark-all-read", { customerId })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2">
            <Bell size={18} /> Notifications
          </h1>
          <p className="text-sm text-muted-foreground">Refill reminders and system notifications</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => markAllReadMutation.mutate()}>
          <CheckCheck size={14} /> Mark all read
        </Button>
      </div>

      {isStaff && (
        <Card>
          <div className="p-4">
            <label className="text-sm font-medium">Customer ID (staff view)</label>
            <Input
              className="mt-1 max-w-sm"
              placeholder="Paste a customer ID to view their notifications..."
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            />
          </div>
        </Card>
      )}

      <Card>
        <div className="divide-y divide-border">
          {data?.map((n: any) => (
            <div
              key={n.id}
              className={`px-5 py-3.5 flex items-start justify-between gap-3 ${
                n.status !== "READ" ? "bg-primary/5" : ""
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{n.title}</p>
                  <Badge tone={n.channel === "IN_APP" ? "muted" : "default"}>{n.channel}</Badge>
                  {n.status === "FAILED" && <Badge tone="destructive">Failed</Badge>}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDate(n.createdAt)}
                </p>
              </div>
              {n.status !== "READ" && (
                <Button size="sm" variant="ghost" onClick={() => markReadMutation.mutate(n.id)}>
                  Mark read
                </Button>
              )}
            </div>
          ))}
          {!isLoading && !data?.length && (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">No notifications</p>
          )}
        </div>
      </Card>
    </div>
  );
}
