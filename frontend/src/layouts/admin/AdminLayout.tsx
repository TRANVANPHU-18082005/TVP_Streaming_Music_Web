import { useState } from "react";
import { Outlet } from "react-router-dom";
import { usePlayerPadding } from "@/hooks/usePlayerPadding";
import { cn } from "@/lib/utils";
import { NetworkStatusBanner } from "@/components/NetworkStatusBanner";
import Sidebar from "@/layouts/admin/components/Sidebar";
import Header from "@/layouts/admin/components/Header";

const AdminLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const paddingProps = usePlayerPadding(20);
  const toggleSidebar = () => setIsCollapsed((prev) => !prev);

  return (
    <div className="relative flex h-screen w-full bg-background text-foreground font-sans antialiased overflow-hidden">
      <Sidebar
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        isCollapsed={isCollapsed}
        toggleSidebar={toggleSidebar}
      />

      <div className="flex flex-1 flex-col min-w-0 transition-all duration-300">
        <Header setIsSidebarOpen={setIsSidebarOpen} />

        <main
          className={cn(
            "flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 lg:p-8 scroll-smooth bg-surface-1/35",
            paddingProps.className,
          )}
          style={paddingProps.style}
        >
          <div className="mx-auto max-w-7xl animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>

      <NetworkStatusBanner />

      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-overlay/50 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export default AdminLayout;
