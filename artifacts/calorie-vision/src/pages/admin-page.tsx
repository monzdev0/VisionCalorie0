import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { LayoutDashboard, TrendingUp, Users, DollarSign, Activity, Crown, AlertCircle, Loader2 } from "lucide-react";

const API_BASE = "/api";

interface DashboardData {
  overview: {
    totalUsers: number;
    totalPaid: number;
    totalFree: number;
    monthlyRevenue: string;
    analysesThisMonth: number;
    workoutsThisMonth: number;
  };
  subscribers: {
    id: number;
    name: string;
    email: string;
    tier: string;
    price: number;
    status: string;
    createdAt: string;
  }[];
  pending: {
    id: number;
    name: string;
    email: string;
    tier: string;
    status: string;
    createdAt: string;
  }[];
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof DollarSign; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold font-display">{value}</p>
      <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

export default function AdminPage() {
  const { user, token, isCeo, isLoading } = useAuth();
  const [, navigate] = useLocation();
  const [data, setData] = useState<DashboardData | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && !isCeo) {
      navigate("/");
    }
  }, [isLoading, isCeo, navigate]);

  useEffect(() => {
    if (!token || !isCeo) return;
    setFetching(true);
    fetch(`${API_BASE}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError("Erro ao carregar dashboard"))
      .finally(() => setFetching(false));
  }, [token, isCeo]);

  if (isLoading || fetching) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isCeo) return null;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-center">
        <AlertCircle className="w-10 h-10 text-red-500" />
        <p className="text-lg font-semibold">Erro ao carregar dashboard</p>
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
          <Crown className="w-5 h-5 text-amber-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-display">Dashboard CEO</h1>
          <p className="text-sm text-muted-foreground">Bem-vindo, {user?.name}</p>
        </div>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <StatCard
              icon={DollarSign}
              label="Receita Mensal"
              value={`R$ ${data.overview.monthlyRevenue}`}
              color="bg-green-500/10 text-green-500"
            />
            <StatCard
              icon={Users}
              label="Assinantes Ativos"
              value={data.overview.totalPaid}
              color="bg-blue-500/10 text-blue-500"
            />
            <StatCard
              icon={TrendingUp}
              label="Usuários Total"
              value={data.overview.totalUsers}
              color="bg-purple-500/10 text-purple-500"
            />
            <StatCard
              icon={Activity}
              label="Análises (mês)"
              value={data.overview.analysesThisMonth}
              color="bg-primary/10 text-primary"
            />
            <StatCard
              icon={LayoutDashboard}
              label="Treinos (mês)"
              value={data.overview.workoutsThisMonth}
              color="bg-orange-500/10 text-orange-500"
            />
            <StatCard
              icon={Users}
              label="Free (grátis)"
              value={data.overview.totalFree}
              color="bg-muted text-muted-foreground"
            />
          </div>

          {data.subscribers.length > 0 && (
            <div className="bg-card border border-border/50 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border/50 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <h2 className="font-semibold">Assinantes Ativos ({data.subscribers.length})</h2>
              </div>
              <div className="divide-y divide-border/30">
                {data.subscribers.map((s) => (
                  <div key={s.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{s.name ?? "Sem nome"}</p>
                      <p className="text-xs text-muted-foreground">{s.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${s.tier === "unlimited" ? "bg-primary/10 text-primary" : "bg-blue-500/10 text-blue-500"}`}>
                        {s.tier === "unlimited" ? "Pro" : "Plus"}
                      </span>
                      <span className="text-sm font-bold text-green-500">R$ {s.price.toFixed(2)}/mês</span>
                      <span className="text-xs bg-green-500/10 text-green-600 px-2 py-0.5 rounded-full font-medium">ativo</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.pending.length > 0 && (
            <div className="bg-card border border-amber-500/20 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-amber-500/20 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <h2 className="font-semibold">Pagamentos Pendentes ({data.pending.length})</h2>
              </div>
              <div className="divide-y divide-border/30">
                {data.pending.map((p) => (
                  <div key={p.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{p.name ?? "Sem nome"}</p>
                      <p className="text-xs text-muted-foreground">{p.email}</p>
                    </div>
                    <span className="text-xs bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full font-medium">pendente</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.subscribers.length === 0 && data.pending.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>Nenhum assinante ainda. Compartilhe o app!</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
