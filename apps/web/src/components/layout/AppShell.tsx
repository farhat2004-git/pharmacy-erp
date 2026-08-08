import { Outlet } from "react-router-dom";
import { LogOut, Bell } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";

export function AppShell() {
  const { logout, user } = useAuth();

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-5 sticky top-0 z-10">
          <div className="md:hidden font-semibold text-sm">Pharmacy ERP</div>
          <div className="ml-auto flex items-center gap-3">
            <Link to="/notifications">
              <Button variant="ghost" size="icon" aria-label="Notifications">
                <Bell size={18} />
              </Button>
            </Link>
            <span className="text-sm text-muted-foreground hidden sm:inline">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={() => logout()}>
              <LogOut size={14} /> Logout
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
