import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import {
  Search,
  Coins,
  TrendingDown,
  Users,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  RotateCcw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminStatsCard } from "@/components/admin/AdminStatsCard";
import { CreditBar } from "@/components/admin/CreditBar";
import { AdminActionDialog } from "@/components/admin/AdminActionDialog";
import { toast } from "sonner";

export default function AdminCredits() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [creditAction, setCreditAction] = useState<{
    open: boolean;
    type: "add" | "remove" | "reset" | null;
  }>({ open: false, type: null });
  const [creditAmount, setCreditAmount] = useState("10");

  const limit = 10;

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["admin-credits-stats"],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-credits?action=stats`,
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

  const { data, isLoading } = useQuery({
    queryKey: ["admin-credits-users", page, search],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (search) params.append("search", search);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-credits?${params}`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch credits");
      return response.json();
    },
  });

  const adjustCreditsMutation = useMutation({
    mutationFn: async ({
      userId,
      operation,
      amount,
    }: {
      userId: string;
      operation: string;
      amount: number;
    }) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-credits?action=adjust`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            operation,
            amount,
            reason: `${operation === "add" ? "Adição" : operation === "remove" ? "Remoção" : "Reset"} manual pelo administrador`,
          }),
        }
      );
      if (!response.ok) throw new Error("Failed to adjust credits");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-credits-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-credits-stats"] });
      toast.success("Créditos atualizados com sucesso");
      setCreditAction({ open: false, type: null });
      setSelectedUser(null);
      setCreditAmount("10");
    },
    onError: () => {
      toast.error("Erro ao atualizar créditos");
    },
  });

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const totalPages = Math.ceil((data?.total || 0) / limit);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Gerenciamento de Créditos</h1>
        <p className="text-muted-foreground">
          Visualize e gerencie os créditos de todos os usuários
        </p>
      </div>

      {/* Stats Cards */}
      {statsLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <AdminStatsCard
            title="Total Distribuído"
            value={stats?.total_credits_total || 0}
            icon={Coins}
            iconClassName="bg-blue-100 text-blue-600"
          />
          <AdminStatsCard
            title="Total Consumido"
            value={stats?.total_credits_consumed || 0}
            icon={TrendingDown}
            iconClassName="bg-orange-100 text-orange-600"
          />
          <AdminStatsCard
            title="Usuários com Créditos"
            value={stats?.users_with_credits || 0}
            icon={Users}
            iconClassName="bg-green-100 text-green-600"
          />
          <AdminStatsCard
            title="Usuários Sem Créditos"
            value={stats?.users_without_credits || 0}
            icon={AlertTriangle}
            iconClassName="bg-red-100 text-red-600"
          />
        </div>
      )}

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou email..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Credits Table */}
      <Card>
        <CardHeader>
          <CardTitle>Créditos por Usuário ({data?.total || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Créditos</TableHead>
                      <TableHead>% Usado</TableHead>
                      <TableHead className="w-[200px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.users?.map((user: any) => {
                      const percentage =
                        user.credits_total > 0
                          ? Math.round(
                              ((user.credits_total - user.credits_remaining) /
                                user.credits_total) *
                                100
                            )
                          : 0;

                      return (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                                {user.full_name?.[0]?.toUpperCase() ||
                                  user.email?.[0]?.toUpperCase() ||
                                  "U"}
                              </div>
                              <div>
                                <Link
                                  to={`/admin/users/${user.id}`}
                                  className="font-medium hover:underline"
                                >
                                  {user.full_name || "Sem nome"}
                                </Link>
                                <p className="text-sm text-muted-foreground">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="min-w-[180px]">
                            <CreditBar
                              current={user.credits_remaining || 0}
                              total={user.credits_total || 50}
                              size="sm"
                            />
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                percentage >= 80
                                  ? "text-red-600 font-medium"
                                  : percentage >= 50
                                  ? "text-yellow-600"
                                  : "text-green-600"
                              }
                            >
                              {percentage}%
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setCreditAction({ open: true, type: "add" });
                                }}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setCreditAction({
                                    open: true,
                                    type: "remove",
                                  });
                                }}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setCreditAction({ open: true, type: "reset" });
                                }}
                              >
                                <RotateCcw className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {data?.users?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8">
                          <p className="text-muted-foreground">
                            Nenhum usuário encontrado
                          </p>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Página {page} de {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Próximo
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Credit Action Dialog */}
      <AdminActionDialog
        open={creditAction.open}
        onOpenChange={(open) => {
          setCreditAction((prev) => ({ ...prev, open }));
          if (!open) setSelectedUser(null);
        }}
        title={
          creditAction.type === "add"
            ? "Adicionar Créditos"
            : creditAction.type === "remove"
            ? "Remover Créditos"
            : "Resetar Créditos"
        }
        description={
          creditAction.type === "reset"
            ? `Isso vai restaurar os créditos de ${selectedUser?.full_name || selectedUser?.email} para o valor total.`
            : `${creditAction.type === "add" ? "Adicionar" : "Remover"} créditos para ${selectedUser?.full_name || selectedUser?.email}.`
        }
        confirmLabel="Confirmar"
        onConfirm={() => {
          if (selectedUser) {
            adjustCreditsMutation.mutate({
              userId: selectedUser.id,
              operation: creditAction.type || "add",
              amount:
                creditAction.type === "reset" ? 0 : parseInt(creditAmount) || 0,
            });
          }
        }}
        isLoading={adjustCreditsMutation.isPending}
      />
    </div>
  );
}
