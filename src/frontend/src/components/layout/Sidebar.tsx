import { isOrgAdmin, useCurrentUser } from "@/hooks/useAdminQueries";
import { useIsPlatformAdmin } from "@/hooks/useFactoryQueries";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard,
  MessageSquare,
  Settings2,
  Shield,
  Upload,
  User,
} from "lucide-react";

export function Sidebar() {
  const { identity } = useInternetIdentity();
  const principal = identity?.getPrincipal().toText() ?? "";
  const { data: user } = useCurrentUser();
  const isAdmin = isOrgAdmin(user?.role);
  const isPlatformAdmin = useIsPlatformAdmin();

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/messaging", label: "SovChat", icon: MessageSquare },
    ...(isAdmin
      ? [
          { to: "/admin", label: "Admin", icon: Shield },
          { to: "/migration", label: "Migration", icon: Upload },
        ]
      : []),
    ...(isPlatformAdmin
      ? [{ to: "/platform-admin", label: "Platform Admin", icon: Settings2 }]
      : []),
  ];

  return (
    <aside className="flex h-full w-64 flex-col border-r border-[#E2E8F0] bg-white">
      <div className="flex h-14 items-center gap-2.5 border-b border-[#E2E8F0] px-5">
        <Shield className="h-5 w-5 text-[#2563EB]" />
        <span className="font-display text-sm font-semibold text-[#0F172A] tracking-tight">
          SovereignSuite
        </span>
      </div>

      <nav className="flex-1 space-y-1.5 p-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-[#475569] transition-all duration-200 hover:bg-[#F8FAFC] hover:text-[#2563EB] [&.active]:bg-[#EFF6FF] [&.active]:text-[#2563EB] [&.active]:border-l-[6px] [&.active]:border-[#2563EB]"
              activeProps={{ className: "active" }}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#E2E8F0] p-4 bg-[#F8FAFC]">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-[#E2E8F0]">
            <User className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-xs font-semibold text-[#0F172A]">
              {principal ? `${principal.slice(0, 8)}…` : "Guest"}
            </p>
            {user?.role && (
              <p className="text-[10px] text-[#64748B] font-medium uppercase tracking-wider">
                {isOrgAdmin(user.role) ? "Administrator" : "User"}
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
