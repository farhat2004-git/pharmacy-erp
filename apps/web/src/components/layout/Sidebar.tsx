import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Truck,
  Bell,
  BarChart3,
  ShieldCheck,
  History,
  Settings,
  Pill,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  permission?: string;
}

const NAV: { section?: string; items: NavItem[] }[] = [
  { items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }] },
  {
    section: "Sales",
    items: [
      { label: "New Sale (POS)", to: "/sales/new", icon: ShoppingCart, permission: "sales:write" },
      { label: "Sales History", to: "/sales", icon: History, permission: "sales:read" },
    ],
  },
  {
    section: "Purchases",
    items: [{ label: "Purchases", to: "/purchases", icon: Truck, permission: "purchases:read" }],
  },
  {
    section: "Inventory",
    items: [
      { label: "Medicines", to: "/medicines", icon: Pill, permission: "medicines:read" },
      { label: "Inventory & Stock", to: "/inventory", icon: Package, permission: "inventory:read" },
      { label: "Expiry Management", to: "/inventory/expiry", icon: Package, permission: "inventory:read" },
    ],
  },
  {
    section: "Customers",
    items: [
      { label: "Customers", to: "/customers", icon: Users, permission: "customers:read" },
      { label: "Refill Tracking", to: "/refills", icon: Bell, permission: "refills:read" },
    ],
  },
  {
    section: "Other",
    items: [
      { label: "Suppliers", to: "/suppliers", icon: Truck, permission: "suppliers:read" },
      { label: "Notifications", to: "/notifications", icon: Bell },
      { label: "Reports", to: "/reports", icon: BarChart3, permission: "reports:read" },
      { label: "Users & Roles", to: "/users", icon: ShieldCheck, permission: "*" },
      { label: "Audit Logs", to: "/audit-logs", icon: History, permission: "*" },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
];

export function Sidebar() {
  const { can, user } = useAuth();

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col border-r border-border bg-card h-screen sticky top-0">
      <div className="h-14 flex items-center gap-2 px-5 border-b border-border">
        <div className="h-7 w-7 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
          Rx
        </div>
        <span className="font-semibold text-sm">Pharmacy ERP</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
        {NAV.map((group, i) => {
          const visibleItems = group.items.filter(
            (item) => !item.permission || item.permission === "*" ? true : can(item.permission)
          );
          if (!visibleItems.length) return null;
          return (
            <div key={i}>
              {group.section && (
                <p className="px-2 mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.section}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )
                    }
                  >
                    <item.icon size={16} />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border text-xs text-muted-foreground">
        <p className="font-medium text-foreground">{user?.name}</p>
        <p>{user?.role.replace("_", " ")}</p>
      </div>
    </aside>
  );
}
