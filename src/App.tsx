import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MainLayout } from "@/components/layout/MainLayout";
import { AdminProtectedRoute } from "@/components/admin/AdminProtectedRoute";
import { AdminLayout } from "@/components/admin/AdminLayout";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import PlanoMarketing from "./pages/PlanoMarketing";
import PlanoMarketingDetalhes from "./pages/PlanoMarketingDetalhes";
import AvaliadorInstagram from "./pages/AvaliadorInstagram";
import Fanometro from "./pages/Fanometro";
import GeradorCampanha from "./pages/GeradorCampanha";
import Perfil from "./pages/Perfil";
import ComprarCreditos from "./pages/ComprarCreditos";
import NotFound from "./pages/NotFound";
// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserDetails from "./pages/admin/AdminUserDetails";
import AdminCredits from "./pages/admin/AdminCredits";
import AdminSubscriptions from "./pages/admin/AdminSubscriptions";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminSettings from "./pages/admin/AdminSettings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutos - dados considerados "fresh"
      gcTime: 10 * 60 * 1000, // 10 minutos - cache garbage collection (antigo cacheTime)
      refetchOnWindowFocus: false, // Não refetch ao focar janela
      retry: 1, // Apenas 1 retry em caso de falha
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminProtectedRoute><AdminLayout /></AdminProtectedRoute>}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="users/:id" element={<AdminUserDetails />} />
              <Route path="credits" element={<AdminCredits />} />
              <Route path="subscriptions" element={<AdminSubscriptions />} />
              <Route path="audit-logs" element={<AdminAuditLogs />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
            {/* User Routes */}
            <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/plano-marketing" element={<PlanoMarketing />} />
              <Route path="/plano-marketing/:id" element={<PlanoMarketingDetalhes />} />
              <Route path="/avaliador-instagram" element={<AvaliadorInstagram />} />
              <Route path="/fanometro" element={<Fanometro />} />
              <Route path="/gerador-campanha" element={<GeradorCampanha />} />
              <Route path="/perfil" element={<Perfil />} />
              <Route path="/comprar-creditos" element={<ComprarCreditos />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
