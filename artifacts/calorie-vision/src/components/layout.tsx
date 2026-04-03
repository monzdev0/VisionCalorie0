import { Link, useLocation } from "wouter";
import { Camera, Moon, Sun, Monitor, Dumbbell, Brain, LogIn, LogOut, User, LayoutDashboard } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { AuthModal } from "@/components/auth-modal";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();
  const { user, logout, isCeo, isLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  const navItems = [
    { href: "/", label: "Análise", icon: Camera },
    { href: "/treinos", label: "Treinos", icon: Dumbbell },
    { href: "/foco", label: "Foco", icon: Brain },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background relative selection:bg-primary/20">
      <header className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group outline-none">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-primary/70 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25 group-hover:scale-105 transition-transform duration-300">
              <Camera className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">CalorieVision</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-muted/50 p-1 rounded-full border border-border/50">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href} className="relative px-5 py-1.5 rounded-full text-sm font-medium outline-none transition-colors hover:text-foreground">
                  {isActive && (
                    <motion.div
                      layoutId="desktop-nav-indicator"
                      className="absolute inset-0 bg-background rounded-full shadow-sm border border-border/50"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <span className={cn("relative z-10", isActive ? "text-foreground" : "text-muted-foreground")}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button 
              onClick={cycleTheme}
              className="p-2 rounded-full hover:bg-muted transition-colors outline-none text-muted-foreground hover:text-foreground"
              aria-label="Toggle theme"
            >
              {theme === "light" ? <Sun className="w-5 h-5" /> : theme === "dark" ? <Moon className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
            </button>

            {!isLoading && (
              user ? (
                <div className="flex items-center gap-2">
                  {isCeo && (
                    <Link href="/admin" className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold hover:bg-amber-500/20 transition-colors">
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      Admin
                    </Link>
                  )}
                  <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/70 border border-border/50">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground max-w-[120px] truncate">{user.name}</span>
                    {user.tier !== "free" && (
                      <span className="text-[10px] font-bold uppercase bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                        {user.tier === "unlimited" ? "Pro" : "Plus"}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={logout}
                    className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                    title="Sair"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setAuthOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span className="hidden sm:inline">Entrar</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-24 pb-24 md:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-background/80 backdrop-blur-xl border-t border-border/50 pb-safe">
        <div className="flex items-center justify-around p-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 min-w-[80px] rounded-xl outline-none transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <Icon className={cn("w-6 h-6", isActive && "stroke-[2.5px]")} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
          {!isLoading && !user && (
            <button
              onClick={() => setAuthOpen(true)}
              className="flex flex-col items-center gap-1 p-2 min-w-[80px] rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <LogIn className="w-6 h-6" />
              <span className="text-[10px] font-medium">Entrar</span>
            </button>
          )}
          {isCeo && (
            <Link href="/admin" className="flex flex-col items-center gap-1 p-2 min-w-[80px] rounded-xl text-amber-500 hover:bg-muted/50 transition-colors">
              <LayoutDashboard className="w-6 h-6" />
              <span className="text-[10px] font-medium">Admin</span>
            </Link>
          )}
        </div>
      </nav>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
