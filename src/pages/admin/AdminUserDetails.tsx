import { useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowLeft,
  User,
  Building2,
  Coins,
  Shield,
  Activity,
  Plus,
  Minus,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { UserStatusBadge } from "@/components/admin/UserStatusBadge";
import { RoleBadge } from "@/components/admin/RoleBadge";
import { CreditBar } from "@/components/admin/CreditBar";
import { AdminActionDialog } from "@/components/admin/AdminActionDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminUserDetails() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const defaultTab = searchParams.get("tab") || "profile";
  const queryClient = useQueryClient();

  const [creditAmount, setCreditAmount] = useState("10");
  const [creditReason, setCreditReason] = useState("");
  const [creditAction, setCreditAction] = useState<{
    open: boolean;
    type: "add" | "remove" | "reset" | null;
  }>({ open: false, type: null });
  const [roleAction, setRoleAction] = useState<{
    open: boolean;
    role: string;
    action: "add" | "remove";
  } | null>(null);

  const { data: user, isLoading } = useQuery({
    queryKey: ["admin-user", id],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users?userId=${id}`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch user");
      return response.json();
    },
    enabled: !!id,
  });

  const adjustCreditsMutation = useMutation({
    mutationFn: async ({
      operation,
      amount,
      reason,
    }: {
      operation: string;
      amount: number;
      reason?: string;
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
            userId: id,
            operation,
            amount,
            reason,
          }),
        }
      );
      if (!response.ok) throw new Error("Failed to adjust credits");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user", id] });
      toast.success("Créditos atualizados com sucesso");
      setCreditAction({ open: false, type: null });
      setCreditAmount("10");
      setCreditReason("");
    },
    onError: () => {
      toast.error("Erro ao atualizar créditos");
    },
  });

  const setRoleMutation = useMutation({
    mutationFn: async ({
      role,
      action,
    }: {
      role: string;
      action: "add" | "remove";
    }) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users?action=set-role`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: id,
            role,
            action,
          }),
        }
      );
      if (!response.ok) throw new Error("Failed to set role");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user", id] });
      toast.success("Role atualizada com sucesso");
      setRoleAction(null);
    },
    onError: () => {
      toast.error("Erro ao atualizar role");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Usuário não encontrado</p>
        <Link to="/admin/users">
          <Button variant="link">Voltar para lista</Button>
        </Link>
      </div>
    );
  }

  const userRoles = user.roles || [];
  const hasRole = (role: string) => userRoles.includes(role);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/admin/users">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">
              {user.profile?.full_name || "Sem nome"}
            </h1>
            <UserStatusBadge isActive={user.profile?.is_active !== false} />
          </div>
          <p className="text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <Tabs defaultValue={defaultTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="profile">
            <User className="h-4 w-4 mr-2" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="credits">
            <Coins className="h-4 w-4 mr-2" />
            Créditos
          </TabsTrigger>
          <TabsTrigger value="roles">
            <Shield className="h-4 w-4 mr-2" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="activity">
            <Activity className="h-4 w-4 mr-2" />
            Atividade
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Informações Pessoais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Nome Completo
                  </label>
                  <p className="font-medium">
                    {user.profile?.full_name || "-"}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Email
                  </label>
                  <p className="font-medium">{user.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Telefone
                  </label>
                  <p className="font-medium">{user.profile?.phone || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    CPF
                  </label>
                  <p className="font-medium">{user.cpf_decrypted || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Cargo
                  </label>
                  <p className="font-medium">{user.profile?.cargo || "-"}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Informações da Empresa
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Nome da Empresa
                  </label>
                  <p className="font-medium">
                    {user.profile?.company_name || "-"}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    CNPJ
                  </label>
                  <p className="font-medium">{user.cnpj_decrypted || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Segmento
                  </label>
                  <p className="font-medium">{user.profile?.segmento || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Cidade
                  </label>
                  <p className="font-medium">{user.profile?.city || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Cadastro em
                  </label>
                  <p className="font-medium">
                    {user.profile?.created_at
                      ? format(
                          new Date(user.profile.created_at),
                          "dd/MM/yyyy 'às' HH:mm",
                          { locale: ptBR }
                        )
                      : "-"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Credits Tab */}
        <TabsContent value="credits" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5" />
                Saldo de Créditos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="max-w-md">
                <CreditBar
                  current={user.credits?.credits_remaining || 0}
                  total={user.credits?.credits_total || 50}
                  size="lg"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => setCreditAction({ open: true, type: "add" })}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Créditos
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    setCreditAction({ open: true, type: "remove" })
                  }
                >
                  <Minus className="h-4 w-4 mr-2" />
                  Remover Créditos
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setCreditAction({ open: true, type: "reset" })}
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Resetar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Transaction History */}
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Transações</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Saldo Após</TableHead>
                    <TableHead>Descrição</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {user.transactions?.map((tx: any) => (
                    <TableRow key={tx.id}>
                      <TableCell>
                        {format(new Date(tx.created_at), "dd/MM/yyyy HH:mm", {
                          locale: ptBR,
                        })}
                      </TableCell>
                      <TableCell>{tx.transaction_type}</TableCell>
                      <TableCell
                        className={
                          tx.amount > 0 ? "text-green-600" : "text-red-600"
                        }
                      >
                        {tx.amount > 0 ? "+" : ""}
                        {tx.amount}
                      </TableCell>
                      <TableCell>{tx.balance_after}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {tx.description}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!user.transactions?.length && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <p className="text-muted-foreground">
                          Nenhuma transação encontrada
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Gerenciamento de Roles
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  Roles Atuais
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {userRoles.length > 0 ? (
                    userRoles.map((role: string) => (
                      <RoleBadge key={role} role={role} />
                    ))
                  ) : (
                    <RoleBadge role="user" />
                  )}
                </div>
              </div>

              <div className="border-t pt-6">
                <label className="text-sm font-medium text-muted-foreground mb-3 block">
                  Atribuir/Remover Role
                </label>
                <div className="flex flex-wrap gap-4">
                  {["admin", "super_admin"].map((role) => (
                    <div
                      key={role}
                      className="flex items-center gap-2 p-3 border rounded-lg"
                    >
                      <RoleBadge role={role} />
                      {hasRole(role) ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            setRoleAction({
                              open: true,
                              role,
                              action: "remove",
                            })
                          }
                        >
                          Remover
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() =>
                            setRoleAction({ open: true, role, action: "add" })
                          }
                        >
                          Atribuir
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-primary">
                  {user.activity?.planos_marketing || 0}
                </p>
                <p className="text-sm text-muted-foreground">
                  Planos de Marketing
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-primary">
                  {user.activity?.avaliacoes_instagram || 0}
                </p>
                <p className="text-sm text-muted-foreground">
                  Avaliações Instagram
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-primary">
                  {user.activity?.roteiros_vse || 0}
                </p>
                <p className="text-sm text-muted-foreground">Roteiros VSE</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-primary">
                  {user.activity?.campanhas_fanometro || 0}
                </p>
                <p className="text-sm text-muted-foreground">
                  Campanhas Fanômetro
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Credit Action Dialog */}
      <AdminActionDialog
        open={creditAction.open}
        onOpenChange={(open) => setCreditAction((prev) => ({ ...prev, open }))}
        title={
          creditAction.type === "add"
            ? "Adicionar Créditos"
            : creditAction.type === "remove"
            ? "Remover Créditos"
            : "Resetar Créditos"
        }
        description={
          creditAction.type === "reset"
            ? "Isso vai restaurar os créditos para o valor total do plano."
            : `Quantos créditos deseja ${
                creditAction.type === "add" ? "adicionar" : "remover"
              }?`
        }
        confirmLabel="Confirmar"
        onConfirm={() => {
          if (creditAction.type === "reset") {
            adjustCreditsMutation.mutate({
              operation: "reset",
              amount: 0,
              reason: creditReason || "Reset manual pelo administrador",
            });
          } else {
            adjustCreditsMutation.mutate({
              operation: creditAction.type || "add",
              amount: parseInt(creditAmount) || 0,
              reason:
                creditReason ||
                `${creditAction.type === "add" ? "Adição" : "Remoção"} manual pelo administrador`,
            });
          }
        }}
        isLoading={adjustCreditsMutation.isPending}
      />

      {/* Role Action Dialog */}
      {roleAction && (
        <AdminActionDialog
          open={roleAction.open}
          onOpenChange={(open) => !open && setRoleAction(null)}
          title={`${roleAction.action === "add" ? "Atribuir" : "Remover"} Role`}
          description={`Tem certeza que deseja ${
            roleAction.action === "add" ? "atribuir" : "remover"
          } a role "${roleAction.role}" ${
            roleAction.action === "add" ? "para" : "de"
          } este usuário?`}
          confirmLabel="Confirmar"
          onConfirm={() =>
            setRoleMutation.mutate({
              role: roleAction.role,
              action: roleAction.action,
            })
          }
          isLoading={setRoleMutation.isPending}
          variant={roleAction.action === "remove" ? "destructive" : "default"}
        />
      )}
    </div>
  );
}
