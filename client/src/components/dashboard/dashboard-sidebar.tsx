"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Banknote,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarCheck2,
  CalendarDays,
  FileText,
  LayoutDashboard,
  Megaphone,
  Settings2,
  UsersRound,
} from "lucide-react";
import type { AuthRole } from "@/services/auth-api";
import { BrandMark } from "@/components/ui/brand-mark";

type Props = { role: AuthRole };

export function DashboardSidebar({ role }: Props) {
  const pathname = usePathname();
  const peopleAdmin = role === "super_admin" || role === "hr_manager";
  const links = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/employees", label: "Employees", icon: UsersRound },
    { href: "/documents", label: "Documents", icon: FileText },
    { href: "/performance", label: "Performance", icon: Activity },
    ...(peopleAdmin
      ? [{ href: "/departments", label: "Departments", icon: Building2 }]
      : []),
    ...(peopleAdmin
      ? [
          {
            href: "/recruitment",
            label: "Recruitment",
            icon: BriefcaseBusiness,
          },
        ]
      : []),
    ...(peopleAdmin
      ? [{ href: "/reports", label: "Reports", icon: BarChart3 }]
      : []),
    { href: "/attendance", label: "Attendance", icon: CalendarCheck2 },
    { href: "/leaves", label: "Leaves", icon: CalendarDays },
    { href: "/payroll", label: "Payroll", icon: Banknote },
    { href: "/announcements", label: "Announcements", icon: Megaphone },
    {
      href: "/workspace",
      label: peopleAdmin ? "People & access" : "My account",
      icon: peopleAdmin ? UsersRound : Settings2,
    },
  ];

  return (
    <aside className="dashboard-sidebar">
      <BrandMark href="/dashboard" />
      <span className="dashboard-nav-label">WORKSPACE</span>
      <nav aria-label="Workspace navigation">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            className={`dashboard-nav-link${pathname === href || pathname.startsWith(`${href}/`) ? " active" : ""}`}
            href={href}
            key={href}
            aria-current={
              pathname === href || pathname.startsWith(`${href}/`)
                ? "page"
                : undefined
            }
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="dashboard-sidebar-note">
        <span className="sidebar-note-icon">
          <UsersRound size={16} />
        </span>
        <strong>People first, always.</strong>
        <span>Your organization, thoughtfully in sync.</span>
      </div>
    </aside>
  );
}
