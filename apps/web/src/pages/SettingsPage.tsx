import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAuth } from "@/context/AuthContext";

export function SettingsPage() {
  const { user } = useAuth();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">Account and system preferences</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="text-sm space-y-2">
          <p><span className="text-muted-foreground">Name:</span> {user?.name}</p>
          <p><span className="text-muted-foreground">Email:</span> {user?.email}</p>
          <p><span className="text-muted-foreground">Role:</span> {user?.role}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Notification Channels</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          WhatsApp and Email notification providers are configured via environment variables on the API
          (WHATSAPP_ENABLED, EMAIL_ENABLED). When disabled or unconfigured, the system automatically falls back
          to a mock provider that logs messages and still exercises the full notification pipeline.
        </CardContent>
      </Card>
    </div>
  );
}
