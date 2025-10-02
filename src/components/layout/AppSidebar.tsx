import { Home, Target, Instagram, BarChart3, Video } from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const menuItems = [
  { title: "Tela Inicial", url: "/", icon: Home },
  { title: "Plano de Marketing", url: "/plano-marketing", icon: Target },
  { title: "Avaliador de Instagram", url: "/avaliador-instagram", icon: Instagram },
  { title: "Fãdômetro", url: "/fanometro", icon: BarChart3 },
  { title: "Gerador de Campanha", url: "/gerador-campanha", icon: Video },
];

export const AppSidebar = () => {
  const { open } = useSidebar();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarContent>
        <div className="p-4 flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-primary flex items-center justify-center text-white font-bold text-lg shrink-0">
            SNF
          </div>
          {open && (
            <div className="flex flex-col">
              <span className="font-bold text-sm leading-tight">Seu negócio</span>
              <span className="font-bold text-sm text-primary leading-tight">famoso</span>
            </div>
          )}
        </div>
        
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      className={({ isActive }) =>
                        isActive
                          ? "bg-sidebar-accent text-sidebar-primary font-medium"
                          : "hover:bg-sidebar-accent/50"
                      }
                    >
                      <item.icon className="w-5 h-5" />
                      {open && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};
