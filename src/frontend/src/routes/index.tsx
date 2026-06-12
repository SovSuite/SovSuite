import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
// Standardizing accent colors for a consistent SaaS look
const ACCENT_CLASSES = [
  "border-t-4 border-t-[#2563EB]", // Blue
  "border-t-4 border-t-[#06B6D4]", // Cyan
  "border-t-4 border-t-[#F97316]", // Coral
];
const TILES = [
  {
    label: "SovChat",
    path: "/messaging",
    icon: MessageSquare,
    desc: "Encrypted team collaboration",
  },
];
export function DashboardPage() {
  const { identity } = useInternetIdentity();
  const principal = identity?.getPrincipal().toText() ?? "";
  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">
          Welcome back
        </h1>
        <p className="text-[#475569]">
          Your workspace is fully isolated and secure — only your team can
          access this data.
        </p>
        {principal && (
          <p className="font-mono text-xs text-[#94A3B8]">
            Principal: {principal.slice(0, 16)}…{principal.slice(-8)}
          </p>
        )}
      </div>
      {/* Tiles Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile, idx) => {
          const Icon = tile.icon;
          return (
            <Link
              key={tile.path}
              data-ocid={`dashboard.tile.${idx + 1}`}
              to={tile.path}
              className={`group relative rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] transition-all duration-200 hover:shadow-lg hover:-translate-y-1 ${ACCENT_CLASSES[idx % ACCENT_CLASSES.length]}`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F8FAFC]">
                  <Icon className="h-6 w-6 text-[#2563EB]" />
                </div>
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                {tile.label}
              </h3>
              <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                {tile.desc}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
