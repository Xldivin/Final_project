import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <div className="md:pl-64 transition-all duration-300">
        <TopBar />
        <main className="p-4 md:p-6 animate-fade-in overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
