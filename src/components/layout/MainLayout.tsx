import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Header } from "./Header";
import { AppSidebar } from "./AppSidebar";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen flex w-full bg-gray-50 overflow-x-hidden">
      <Header
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        sidebarExpanded={sidebarExpanded}
        setSidebarExpanded={setSidebarExpanded}
      />
      <AppSidebar 
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        sidebarExpanded={sidebarExpanded}
      />
      <main 
        className="flex-1 pt-14 transition-all duration-300 lg:ml-16 overflow-x-hidden w-full"
        style={{
          marginLeft: sidebarExpanded ? '240px' : undefined
        }}
      >
        <div className="p-3 sm:p-4 lg:p-6">
          <Outlet key={location.pathname} />
        </div>
      </main>
      <WhatsAppButton />
    </div>
  );
};
