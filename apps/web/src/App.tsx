import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";

import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { MedicinesPage } from "@/pages/MedicinesPage";
import { InventoryPage } from "@/pages/InventoryPage";
import { ExpiryManagementPage } from "@/pages/ExpiryManagementPage";
import { NewSalePage } from "@/pages/NewSalePage";
import { SalesHistoryPage } from "@/pages/SalesHistoryPage";
import { PurchasesPage } from "@/pages/PurchasesPage";
import { CustomersPage } from "@/pages/CustomersPage";
import { RefillsPage } from "@/pages/RefillsPage";
import { SuppliersPage } from "@/pages/SuppliersPage";
import { NotificationsPage } from "@/pages/NotificationsPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { UsersPage } from "@/pages/UsersPage";
import { AuditLogsPage } from "@/pages/AuditLogsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" richColors />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<DashboardPage />} />
              <Route
                path="/medicines"
                element={
                  <ProtectedRoute permission="medicines:read">
                    <MedicinesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inventory"
                element={
                  <ProtectedRoute permission="inventory:read">
                    <InventoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inventory/expiry"
                element={
                  <ProtectedRoute permission="inventory:read">
                    <ExpiryManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sales/new"
                element={
                  <ProtectedRoute permission="sales:write">
                    <NewSalePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sales"
                element={
                  <ProtectedRoute permission="sales:read">
                    <SalesHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/purchases"
                element={
                  <ProtectedRoute permission="purchases:read">
                    <PurchasesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customers"
                element={
                  <ProtectedRoute permission="customers:read">
                    <CustomersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/refills"
                element={
                  <ProtectedRoute permission="refills:read">
                    <RefillsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/suppliers"
                element={
                  <ProtectedRoute permission="suppliers:read">
                    <SuppliersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute permission="reports:read">
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <ProtectedRoute permission="*">
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute permission="*">
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
