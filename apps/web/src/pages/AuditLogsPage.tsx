import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

export function AuditLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => (await api.get("/audit-logs")).data.data,
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Audit Logs</h1>
        <p className="text-sm text-muted-foreground">Admin-only: full history of sensitive system actions</p>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-y border-border">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">When</th>
                <th className="text-left font-medium px-5 py-2.5">User</th>
                <th className="text-left font-medium px-5 py-2.5">Action</th>
                <th className="text-left font-medium px-5 py-2.5">Entity</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((log: any) => (
                <tr key={log.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 text-muted-foreground">{formatDate(log.createdAt)}</td>
                  <td className="px-5 py-2.5">{log.user?.name ?? "System"}</td>
                  <td className="px-5 py-2.5"><Badge tone="muted">{log.action}</Badge></td>
                  <td className="px-5 py-2.5 text-muted-foreground">{log.entity} {log.entityId ? `#${log.entityId.slice(0, 8)}` : ""}</td>
                </tr>
              ))}
              {!isLoading && !data?.length && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No audit events yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
