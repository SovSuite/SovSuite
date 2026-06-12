import { Button } from "@/components/ui/button";
import { useLocation } from "@tanstack/react-router";
import { LogOut, Search } from "lucide-react";

interface TopBarProps {
  principal: string;
  onLogout: () => void;
}

function truncatePrincipal(principal: string): string {
  if (!principal || principal.length < 16) return principal;
  return `${principal.slice(0, 8)}…${principal.slice(-6)}`;
}

function getModuleTitle(pathname: string): string {
  if (pathname === "/dashboard" || pathname === "/") return "SovereignSuite";
  if (pathname.startsWith("/messaging")) return "Team Messaging";
  if (pathname.startsWith("/admin")) return "Organization Admin";
  if (pathname.startsWith("/migration")) return "Migration Dashboard";
  return "SovereignSuite";
}

export function TopBar({ principal, onLogout }: TopBarProps) {
  const location = useLocation();
  const title = getModuleTitle(location.pathname);

  return (
    <header className="flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white px-6">
      <div className="flex items-center gap-3">
        <h2 className="font-display text-lg font-semibold text-[#0F172A]">
          {title}
        </h2>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden sm:block">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search..."
            className="h-8 w-64 rounded-md border border-[#E2E8F0] bg-slate-50 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all"
          />
        </div>
        <span
          className="hidden rounded-md bg-slate-50 px-2 py-1 text-xs font-mono text-[#475569] sm:inline-block"
          title={principal}
        >
          {truncatePrincipal(principal)}
        </span>
        <Button
          data-ocid="topbar.logout_button"
          variant="ghost"
          size="sm"
          onClick={onLogout}
          className="gap-2 text-[#475569] hover:text-[#0F172A] hover:bg-slate-100"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
