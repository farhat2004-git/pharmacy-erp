import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import { toast } from "sonner";

const DEMO_ACCOUNTS = [
  { role: "Admin", email: "admin@pharmacy.local" },
  { role: "Pharmacist", email: "pharmacist@pharmacy.local" },
  { role: "Cashier", email: "cashier@pharmacy.local" },
  { role: "Inventory Manager", email: "inventory@pharmacy.local" },
  { role: "Customer", email: "customer@pharmacy.local" },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@pharmacy.local");
  const [password, setPassword] = useState("Password123!");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="h-11 w-11 rounded-lg bg-primary mx-auto flex items-center justify-center text-primary-foreground font-bold text-lg">
            Rx
          </div>
          <h1 className="mt-3 text-xl font-semibold">Pharmacy ERP</h1>
          <p className="text-sm text-muted-foreground">Sign in to continue</p>
        </div>

        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-5 text-xs text-muted-foreground">
          <p className="font-medium mb-1.5">Demo accounts (password: Password123!)</p>
          <div className="grid grid-cols-1 gap-1">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                onClick={() => {
                  setEmail(a.email);
                  setPassword("Password123!");
                }}
                className="text-left rounded-md border border-border px-2.5 py-1.5 hover:bg-muted transition-colors"
              >
                <span className="font-medium text-foreground">{a.role}</span> — {a.email}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
