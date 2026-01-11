import { Menu, ArrowLeft, Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import logoAppSnf from "@/assets/logo-app-snf.webp";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { AdminNotificationsPanel } from "./AdminNotificationsPanel";

interface AdminHeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarExpanded: boolean;
  setSidebarExpanded: (expanded: boolean) => void;
}

export const AdminHeader = ({
  sidebarOpen,
  setSidebarOpen,
  sidebarExpanded,
  setSidebarExpanded,
}: AdminHeaderProps) => {
  const { user, signOut } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-gradient-to-r from-red-950 to-red-900 border-b border-red-800">
      <div className="h-full flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 lg:hidden text-white hover:bg-red-800/50"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Desktop Toggle Button */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:flex w-8 h-8 text-white hover:bg-red-800/50"
            onClick={() => setSidebarExpanded(!sidebarExpanded)}
          >
            {sidebarExpanded ? (
              <ArrowLeft className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </Button>

          {/* Logo */}
          <Link to="/admin" className="flex items-center gap-3">
            <img
              src={logoAppSnf}
              alt="App SNF"
              className="h-10 w-auto brightness-0 invert"
            />
            <Badge variant="destructive" className="bg-red-600 hover:bg-red-600">
              <Shield className="w-3 h-3 mr-1" />
              Admin
            </Badge>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <AdminNotificationsPanel />
          
          <Link to="/">
            <Button
              variant="outline"
              size="sm"
              className="border-red-700 text-white hover:bg-red-800/50 bg-transparent"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao App
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 rounded-full hover:bg-red-800/50"
              >
                <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white text-sm font-medium">
                  {user?.user_metadata?.full_name?.[0]?.toUpperCase() ||
                    user?.email?.[0]?.toUpperCase() ||
                    "A"}
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {user?.user_metadata?.full_name || "Administrador"}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.email}
                  </p>
                  <Badge variant="destructive" className="w-fit mt-1 text-xs">
                    Super Admin
                  </Badge>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/">Voltar ao App</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={signOut}>Sair</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};
