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
    <div className="min-h-screen flex w-full bg-gray-50">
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
        className="flex-1 pt-14 transition-all duration-300"
        style={{
          marginLeft: sidebarExpanded ? '240px' : '64px'
        }}
      >
        <div className="p-6">
          <Outlet key={location.pathname} />
        </div>
      </main>
      <WhatsAppButton />
    </div>
  );
};
