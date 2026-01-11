import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Users,
  UserCheck,
  UserX,
  Shield,
  Coins,
  FileText,
  Instagram,
  Video,
  Target,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { AdminStatsCard } from "@/components/admin/AdminStatsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6"];

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-analytics`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch stats");
      return response.json();
    },
  });

  const { data: growth, isLoading: growthLoading } = useQuery({
    queryKey: ["admin-growth"],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-analytics?action=growth`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch growth");
      return response.json();
    },
  });

  const { data: usage, isLoading: usageLoading } = useQuery({
    queryKey: ["admin-usage"],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-analytics?action=usage`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch usage");
      return response.json();
    },
  });

  const usageData = usage
    ? [
        { name: "Planos Marketing", value: usage.planos_marketing || 0 },
        { name: "Avaliações IG", value: usage.avaliacoes_instagram || 0 },
        { name: "Roteiros VSE", value: usage.roteiros_vse || 0 },
        { name: "Fanômetro", value: usage.campanhas_fanometro || 0 },
      ]
    : [];

  if (statsLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Administrativo</h1>
          <p className="text-muted-foreground">
            Visão geral do sistema
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard Administrativo</h1>
        <p className="text-muted-foreground">
          Visão geral do sistema e métricas principais
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <AdminStatsCard
          title="Total de Usuários"
          value={stats?.total_users || 0}
          icon={Users}
          description={`${stats?.users_this_month || 0} este mês`}
          iconClassName="bg-blue-100 text-blue-600"
        />
        <AdminStatsCard
          title="Usuários Ativos"
          value={stats?.active_users || 0}
          icon={UserCheck}
          iconClassName="bg-green-100 text-green-600"
        />
        <AdminStatsCard
          title="Usuários Inativos"
          value={stats?.inactive_users || 0}
          icon={UserX}
          iconClassName="bg-gray-100 text-gray-600"
        />
        <AdminStatsCard
          title="Administradores"
          value={(stats?.super_admins || 0) + (stats?.admins || 0)}
          icon={Shield}
          description={`${stats?.super_admins || 0} super admins`}
          iconClassName="bg-red-100 text-red-600"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <AdminStatsCard
          title="Créditos Restantes"
          value={stats?.total_credits_remaining || 0}
          icon={Coins}
          iconClassName="bg-yellow-100 text-yellow-600"
        />
        <AdminStatsCard
          title="Planos de Marketing"
          value={stats?.total_planos_marketing || 0}
          icon={FileText}
          iconClassName="bg-purple-100 text-purple-600"
        />
        <AdminStatsCard
          title="Avaliações Instagram"
          value={stats?.total_avaliacoes_instagram || 0}
          icon={Instagram}
          iconClassName="bg-pink-100 text-pink-600"
        />
        <AdminStatsCard
          title="Roteiros VSE"
          value={stats?.total_roteiros_vse || 0}
          icon={Video}
          iconClassName="bg-orange-100 text-orange-600"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Crescimento de Usuários
            </CardTitle>
          </CardHeader>
          <CardContent>
            {growthLoading ? (
              <Skeleton className="h-[300px]" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={growth || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ fill: "#ef4444" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Usage Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Uso por Funcionalidade (30 dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {usageLoading ? (
              <Skeleton className="h-[300px]" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={usageData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {usageData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Atividade Recente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-primary">
                {stats?.users_today || 0}
              </p>
              <p className="text-sm text-muted-foreground">Novos usuários hoje</p>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-primary">
                {stats?.users_this_week || 0}
              </p>
              <p className="text-sm text-muted-foreground">Esta semana</p>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-primary">
                {stats?.users_this_month || 0}
              </p>
              <p className="text-sm text-muted-foreground">Este mês</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
