import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import {
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  UserCog,
  Coins,
  Ban,
  CheckCircle,
  KeyRound,
  ChevronLeft,
  ChevronRight,
  UserPlus,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserStatusBadge } from "@/components/admin/UserStatusBadge";
import { RoleBadge } from "@/components/admin/RoleBadge";
import { CreditBar } from "@/components/admin/CreditBar";
import { AdminActionDialog } from "@/components/admin/AdminActionDialog";
import { CreateUserDialog } from "@/components/admin/CreateUserDialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    type: "activate" | "deactivate" | "reset-password" | null;
    user: any;
  }>({ open: false, type: null, user: null });

  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", page, search, statusFilter],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (search) params.append("search", search);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users?${params}`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch users");
      return response.json();
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({
      userId,
      isActive,
    }: {
      userId: string;
      isActive: boolean;
    }) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users?action=toggle-status`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId, isActive }),
        }
      );
      if (!response.ok) throw new Error("Failed to toggle status");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Status do usuário atualizado com sucesso");
      setActionDialog({ open: false, type: null, user: null });
    },
    onError: () => {
      toast.error("Erro ao atualizar status do usuário");
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ userId, email }: { userId: string; email: string }) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users?action=reset-password`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId, email }),
        }
      );
      if (!response.ok) throw new Error("Failed to reset password");
      return response.json();
    },
    onSuccess: () => {
      toast.success("Link de redefinição de senha enviado");
      setActionDialog({ open: false, type: null, user: null });
    },
    onError: () => {
      toast.error("Erro ao enviar link de redefinição");
    },
  });

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const totalPages = Math.ceil((data?.total || 0) / limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gerenciamento de Usuários</h1>
          <p className="text-muted-foreground">
            Visualize e gerencie todos os usuários do sistema
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Novo Usuário
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, email ou empresa..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Ativos</SelectItem>
                <SelectItem value="inactive">Inativos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Usuários ({data?.total || 0})</CardTitle>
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
                      <TableHead>Empresa</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Créditos</TableHead>
                      <TableHead>Cadastro</TableHead>
                      <TableHead className="w-[70px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.users?.map((user: any) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                              {user.full_name?.[0]?.toUpperCase() ||
                                user.email?.[0]?.toUpperCase() ||
                                "U"}
                            </div>
                            <div>
                              <p className="font-medium">
                                {user.full_name || "Sem nome"}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {user.company_name || "-"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <UserStatusBadge isActive={user.is_active !== false} />
                        </TableCell>
                        <TableCell>
                          <RoleBadge role={user.role || "user"} />
                        </TableCell>
                        <TableCell className="min-w-[150px]">
                          <CreditBar
                            current={user.credits_remaining || 0}
                            total={user.credits_total || 50}
                            size="sm"
                          />
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {user.created_at
                              ? format(new Date(user.created_at), "dd/MM/yyyy", {
                                  locale: ptBR,
                                })
                              : "-"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to={`/admin/users/${user.id}`}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  Ver detalhes
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to={`/admin/users/${user.id}?tab=credits`}>
                                  <Coins className="h-4 w-4 mr-2" />
                                  Gerenciar créditos
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to={`/admin/users/${user.id}?tab=roles`}>
                                  <UserCog className="h-4 w-4 mr-2" />
                                  Gerenciar roles
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() =>
                                  setActionDialog({
                                    open: true,
                                    type: "reset-password",
                                    user,
                                  })
                                }
                              >
                                <KeyRound className="h-4 w-4 mr-2" />
                                Resetar senha
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {user.is_active !== false ? (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setActionDialog({
                                      open: true,
                                      type: "deactivate",
                                      user,
                                    })
                                  }
                                  className="text-red-600"
                                >
                                  <Ban className="h-4 w-4 mr-2" />
                                  Desativar usuário
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setActionDialog({
                                      open: true,
                                      type: "activate",
                                      user,
                                    })
                                  }
                                  className="text-green-600"
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Ativar usuário
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                    {data?.users?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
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

      {/* Action Dialogs */}
      <AdminActionDialog
        open={actionDialog.open && actionDialog.type === "activate"}
        onOpenChange={(open) =>
          setActionDialog((prev) => ({ ...prev, open }))
        }
        title="Ativar Usuário"
        description={`Tem certeza que deseja ativar o usuário ${actionDialog.user?.full_name || actionDialog.user?.email}?`}
        confirmLabel="Ativar"
        onConfirm={() =>
          toggleStatusMutation.mutate({
            userId: actionDialog.user.id,
            isActive: true,
          })
        }
        isLoading={toggleStatusMutation.isPending}
      />

      <AdminActionDialog
        open={actionDialog.open && actionDialog.type === "deactivate"}
        onOpenChange={(open) =>
          setActionDialog((prev) => ({ ...prev, open }))
        }
        title="Desativar Usuário"
        description={`Tem certeza que deseja desativar o usuário ${actionDialog.user?.full_name || actionDialog.user?.email}? O usuário não poderá mais acessar o sistema.`}
        confirmLabel="Desativar"
        onConfirm={() =>
          toggleStatusMutation.mutate({
            userId: actionDialog.user.id,
            isActive: false,
          })
        }
        isLoading={toggleStatusMutation.isPending}
        variant="destructive"
      />

      <AdminActionDialog
        open={actionDialog.open && actionDialog.type === "reset-password"}
        onOpenChange={(open) =>
          setActionDialog((prev) => ({ ...prev, open }))
        }
        title="Resetar Senha"
        description={`Um link de redefinição de senha será enviado para ${actionDialog.user?.email}.`}
        confirmLabel="Enviar Link"
        onConfirm={() => resetPasswordMutation.mutate({ userId: actionDialog.user.id, email: actionDialog.user.email })}
        isLoading={resetPasswordMutation.isPending}
      />

      {/* Create User Dialog */}
      <CreateUserDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />
    </div>
  );
}
