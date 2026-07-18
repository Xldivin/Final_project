import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/lib/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { ROLES } from "@/lib/roles";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Forecasting from "./pages/Forecasting";
import Alerts from "./pages/Alerts";
import Reordering from "./pages/Reordering";
import Suppliers from "./pages/Suppliers";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import Users from "./pages/Users";
import Historical from "./pages/Historical";
import POS from "./pages/POS";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Landing from "./pages/Landing";
import ForgotPassword from "./pages/ForgotPassword";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const WithLayout = ({ children }: { children: React.ReactNode }) => (
  <AppLayout>{children}</AppLayout>
);

const adminOnly = [ROLES.ADMIN];
const adminManager = [ROLES.ADMIN, ROLES.MANAGER];
const supplierPages = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPLIER];

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={supplierPages}><WithLayout><Dashboard /></WithLayout></ProtectedRoute>} />
            <Route path="/pos" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><POS /></WithLayout></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Inventory /></WithLayout></ProtectedRoute>} />
            <Route path="/forecasting" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Forecasting /></WithLayout></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Alerts /></WithLayout></ProtectedRoute>} />
            <Route path="/reordering" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Reordering /></WithLayout></ProtectedRoute>} />
            <Route path="/suppliers" element={<ProtectedRoute allowedRoles={supplierPages}><WithLayout><Suppliers /></WithLayout></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Analytics /></WithLayout></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Reports /></WithLayout></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute allowedRoles={adminOnly}><WithLayout><Users /></WithLayout></ProtectedRoute>} />
            <Route path="/historical" element={<ProtectedRoute allowedRoles={adminManager}><WithLayout><Historical /></WithLayout></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
