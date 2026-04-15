import { useState } from "react";
import { Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  Upload,
  ArrowLeftRight,
  PieChart,
  Target,
  BarChart3,
  TrendingUp,
  Heart,
  MessageSquare,
  User,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const menuItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Upload Statement", path: "/upload", icon: Upload },
  { name: "Transactions", path: "/transactions", icon: ArrowLeftRight },
  { name: "Spending Analysis", path: "/spending-analysis", icon: PieChart },
  { name: "Budget Setup", path: "/budget-setup", icon: Target },
  { name: "Budget Report", path: "/budget-report", icon: BarChart3 },
  { name: "Investment Advisor", path: "/investment-advisor", icon: TrendingUp },
  { name: "Financial Health", path: "/financial-health", icon: Heart },
  { name: "SMS Parser", path: "/sms-parser", icon: MessageSquare },
  { name: "Profile", path: "/profile", icon: User },
];

const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/";
};

export function Sidebar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const sidebarContent = (
    <>
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-primary">BachatGo</h1>
            <p className="text-sm text-muted-foreground">SmartSpend</p>
          </div>
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 border-b border-border">
        <p className="text-sm font-semibold text-foreground">{user.name || "Your account"}</p>
        <p className="text-xs text-muted-foreground">{user.email || "Signed in"}</p>
        {user.occupationType && user.occupationType !== "unspecified" && (
          <p className="mt-1 text-xs capitalize text-primary">{user.occupationType}</p>
        )}
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground hover:bg-accent"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-4">
        <div className="mb-3 flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2">
          <span className="text-sm text-muted-foreground">Theme</span>
          <ThemeToggle />
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-foreground transition-colors hover:bg-accent"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden min-h-screen w-72 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
        {sidebarContent}
      </aside>

      <div className="fixed inset-x-0 top-0 z-40 border-b border-border bg-background/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-base font-semibold text-primary">BachatGo</p>
            <p className="text-xs text-muted-foreground">SmartSpend</p>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu overlay"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[86vw] max-w-xs flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
