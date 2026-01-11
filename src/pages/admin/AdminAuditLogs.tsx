import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import {
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  User,
  Shield,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const actionTypeLabels: Record<string, string> = {
  user_activated: "Usuário Ativado",
  user_deactivated: "Usuário Desativado",
  role_change: "Alteração de Role",
  credit_adjustment: "Ajuste de Créditos",
  profile_update: "Atualização de Perfil",
  password_reset: "Reset de Senha",
  user_created: "Usuário Criado",
  subscription_assigned: "Assinatura Atribuída",
  subscription_cancelled: "Assinatura Cancelada",
  plan_created: "Plano Criado",
  plan_updated: "Plano Atualizado",
  plan_toggled: "Status do Plano Alterado",
  bulk_credit_adjustment: "Ajuste de Créditos em Lote",
};

const actionTypeBadgeColors: Record<string, string> = {
  user_activated: "bg-green-100 text-green-800",
  user_deactivated: "bg-red-100 text-red-800",
  role_change: "bg-purple-100 text-purple-800",
  credit_adjustment: "bg-yellow-100 text-yellow-800",
  profile_update: "bg-blue-100 text-blue-800",
  password_reset: "bg-orange-100 text-orange-800",
  user_created: "bg-green-100 text-green-800",
  subscription_assigned: "bg-indigo-100 text-indigo-800",
  subscription_cancelled: "bg-red-100 text-red-800",
  plan_created: "bg-green-100 text-green-800",
  plan_updated: "bg-blue-100 text-blue-800",
  plan_toggled: "bg-yellow-100 text-yellow-800",
  bulk_credit_adjustment: "bg-orange-100 text-orange-800",
};

export default function AdminAuditLogs() {
  const [page, setPage] = useState(1);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", page],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const params = new URLSearchParams({
        action: "audit-logs",
        page: page.toString(),
        limit: limit.toString(),
      });

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-analytics?${params}`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return response.json();
    },
  });

  const totalPages = Math.ceil((data?.total || 0) / limit);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Logs de Auditoria</h1>
        <p className="text-muted-foreground">
          Histórico de todas as ações administrativas
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Logs ({data?.total || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]"></TableHead>
                      <TableHead>Data/Hora</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>Usuário Afetado</TableHead>
                      <TableHead>Descrição</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.logs?.map((log: any) => (
                      <Collapsible key={log.id} asChild>
                        <>
                          <TableRow className="hover:bg-muted/50">
                            <TableCell>
                              <CollapsibleTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setExpandedRow(
                                      expandedRow === log.id ? null : log.id
                                    )
                                  }
                                >
                                  {expandedRow === log.id ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </Button>
                              </CollapsibleTrigger>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm">
                                {format(
                                  new Date(log.created_at),
                                  "dd/MM/yyyy HH:mm:ss",
                                  { locale: ptBR }
                                )}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                                  <Shield className="h-4 w-4 text-red-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium">
                                    {log.admin?.full_name || "Admin"}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {log.admin?.email}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className={
                                  actionTypeBadgeColors[log.action_type] ||
                                  "bg-gray-100 text-gray-800"
                                }
                              >
                                {actionTypeLabels[log.action_type] ||
                                  log.action_type}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {log.target_user ? (
                                <Link
                                  to={`/admin/users/${log.target_user_id}`}
                                  className="flex items-center gap-2 hover:underline"
                                >
                                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                                    <User className="h-3 w-3 text-primary" />
                                  </div>
                                  <span className="text-sm">
                                    {log.target_user?.full_name ||
                                      log.target_user?.email ||
                                      "Usuário"}
                                  </span>
                                </Link>
                              ) : (
                                <span className="text-muted-foreground text-sm">
                                  -
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="max-w-xs truncate">
                              {log.action_description || "-"}
                            </TableCell>
                          </TableRow>
                          <CollapsibleContent asChild>
                            <TableRow className="bg-muted/30">
                              <TableCell colSpan={6} className="py-4">
                                <div className="space-y-2">
                                  <p className="text-sm font-medium">
                                    Detalhes da Ação:
                                  </p>
                                  {log.details ? (
                                    <pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto">
                                      {JSON.stringify(log.details, null, 2)}
                                    </pre>
                                  ) : (
                                    <p className="text-sm text-muted-foreground">
                                      Sem detalhes adicionais
                                    </p>
                                  )}
                                  {log.ip_address && (
                                    <p className="text-xs text-muted-foreground">
                                      IP: {log.ip_address}
                                    </p>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        </>
                      </Collapsible>
                    ))}
                    {data?.logs?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <p className="text-muted-foreground">
                            Nenhum log encontrado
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
    </div>
  );
}
