import { useState } from "react";
import { Home, Target, Instagram, BarChart3, Video, Shield } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "@/hooks/useAdminAuth";

interface AppSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarExpanded: boolean;
}

const menuItems = [
  { title: "Tela Inicial", url: "/", icon: Home },
  { title: "Plano de Marketing", url: "/plano-marketing", icon: Target },
  { title: "Avaliador de Instagram", url: "/avaliador-instagram", icon: Instagram },
  { title: "Fãdômetro", url: "/fanometro", icon: BarChart3 },
  { title: "Gerador de Campanha", url: "/gerador-campanha", icon: Video },
];

export const AppSidebar = ({ sidebarOpen, setSidebarOpen, sidebarExpanded }: AppSidebarProps) => {
  const location = useLocation();
  const [isHovered, setIsHovered] = useState(false);
  const { isSuperAdmin } = useAdminAuth();
  
  const shouldExpand = sidebarExpanded || isHovered;

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex fixed left-0 top-14 bottom-0 z-40 bg-white border-r border-gray-200 flex-col transition-all duration-300",
          shouldExpand ? "w-60" : "w-16"
        )}
        onMouseEnter={() => !sidebarExpanded && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <nav className="flex-1 p-2 space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.url;
            return (
              <NavLink
                key={item.url}
                to={item.url}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-lg transition-all relative group",
                  isActive 
                    ? "bg-blue-50 text-primary" 
                    : "text-gray-600 hover:bg-gray-100"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {shouldExpand && (
                  <span className="text-sm font-medium whitespace-nowrap">
                    {item.title}
                  </span>
                )}
                {isActive && (
                  <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-primary" />
                )}
              </NavLink>
            );
          })}
          {isSuperAdmin && (
            <NavLink
              to="/admin"
              className={cn(
                "flex items-center gap-3 px-3 py-3 rounded-lg transition-all mt-4 border-t pt-4",
                "text-red-600 hover:bg-red-50"
              )}
            >
              <Shield className="w-5 h-5 shrink-0" />
              {shouldExpand && (
                <span className="text-sm font-medium whitespace-nowrap">
                  Painel Admin
                </span>
              )}
            </NavLink>
          )}
        </nav>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed left-0 top-14 bottom-0 w-72 bg-white border-r border-gray-200 z-50 lg:hidden">
            <nav className="flex-1 p-2 space-y-1">
              {menuItems.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <NavLink
                    key={item.url}
                    to={item.url}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-3 rounded-lg transition-all relative",
                      isActive 
                        ? "bg-blue-50 text-primary" 
                        : "text-gray-600 hover:bg-gray-100"
                    )}
                  >
                    <item.icon className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-medium">
                      {item.title}
                    </span>
                    {isActive && (
                      <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-primary" />
                    )}
                  </NavLink>
                );
              })}
              {isSuperAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg transition-all mt-4 border-t pt-4 text-red-600 hover:bg-red-50"
                >
                  <Shield className="w-5 h-5 shrink-0" />
                  <span className="text-sm font-medium">Painel Admin</span>
                </NavLink>
              )}
            </nav>
          </aside>
        </>
      )}
    </>
  );
};
