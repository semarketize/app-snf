import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Coins,
  CreditCard,
  FileText,
  ArrowLeft,
  Shield,
  Settings,
} from "lucide-react";

const adminMenuItems = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
  { title: "Usuários", url: "/admin/users", icon: Users },
  { title: "Créditos", url: "/admin/credits", icon: Coins },
  { title: "Assinaturas", url: "/admin/subscriptions", icon: CreditCard },
  { title: "Logs de Auditoria", url: "/admin/audit-logs", icon: FileText },
  { title: "Configurações", url: "/admin/settings", icon: Settings },
];

interface AdminSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarExpanded: boolean;
}

export const AdminSidebar = ({
  sidebarOpen,
  setSidebarOpen,
  sidebarExpanded,
}: AdminSidebarProps) => {
  return (
    <>
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-14 left-0 z-40 h-[calc(100vh-3.5rem)] bg-gradient-to-b from-red-950 to-red-900 border-r border-red-800 transition-all duration-300",
          // Mobile
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          // Desktop
          "lg:translate-x-0",
          sidebarExpanded ? "lg:w-64" : "lg:w-16"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Admin Badge */}
          <div className={cn(
            "flex items-center gap-2 px-4 py-3 border-b border-red-800",
            !sidebarExpanded && "lg:justify-center lg:px-2"
          )}>
            <Shield className="h-5 w-5 text-red-300" />
            {(sidebarOpen || sidebarExpanded) && (
              <span className="text-sm font-semibold text-red-100">
                Super Admin
              </span>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-4">
            <ul className="space-y-1 px-2">
              {adminMenuItems.map((item) => (
                <li key={item.title}>
                  <NavLink
                    to={item.url}
                    end={item.url === "/admin"}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                        "hover:bg-red-800/50",
                        isActive
                          ? "bg-red-800 text-white"
                          : "text-red-100/80 hover:text-white",
                        !sidebarExpanded && "lg:justify-center lg:px-2"
                      )
                    }
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" />
                    {(sidebarOpen || sidebarExpanded) && (
                      <span>{item.title}</span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Back to App */}
          <div className="border-t border-red-800 p-2">
            <NavLink
              to="/"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                "text-red-100/80 hover:text-white hover:bg-red-800/50",
                !sidebarExpanded && "lg:justify-center lg:px-2"
              )}
            >
              <ArrowLeft className="h-5 w-5 flex-shrink-0" />
              {(sidebarOpen || sidebarExpanded) && <span>Voltar ao App</span>}
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
};
