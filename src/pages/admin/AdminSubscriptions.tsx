import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import {
  CreditCard,
  Plus,
  Edit,
  ToggleLeft,
  ToggleRight,
  Users,
  ChevronLeft,
  ChevronRight,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { AdminActionDialog } from "@/components/admin/AdminActionDialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminSubscriptions() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [planDialog, setPlanDialog] = useState<{
    open: boolean;
    plan: any;
    mode: "create" | "edit";
  }>({ open: false, plan: null, mode: "create" });
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    monthly_credits: "50",
    price: "0",
  });
  const [cancelDialog, setCancelDialog] = useState<{
    open: boolean;
    subscription: any;
  }>({ open: false, subscription: null });

  const limit = 10;

  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ["admin-subscription-plans"],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions?action=plans`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch plans");
      return response.json();
    },
  });

  const { data: subscriptions, isLoading: subscriptionsLoading } = useQuery({
    queryKey: ["admin-user-subscriptions", page],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const params = new URLSearchParams({
        action: "user-subscriptions",
        page: page.toString(),
        limit: limit.toString(),
      });

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions?${params}`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch subscriptions");
      return response.json();
    },
  });

  const createPlanMutation = useMutation({
    mutationFn: async (data: any) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions?action=create-plan`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        }
      );
      if (!response.ok) throw new Error("Failed to create plan");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-subscription-plans"] });
      toast.success("Plano criado com sucesso");
      setPlanDialog({ open: false, plan: null, mode: "create" });
      resetForm();
    },
    onError: () => {
      toast.error("Erro ao criar plano");
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions?action=update-plan`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ planId: id, ...data }),
        }
      );
      if (!response.ok) throw new Error("Failed to update plan");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-subscription-plans"] });
      toast.success("Plano atualizado com sucesso");
      setPlanDialog({ open: false, plan: null, mode: "create" });
      resetForm();
    },
    onError: () => {
      toast.error("Erro ao atualizar plano");
    },
  });

  const togglePlanMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions?action=toggle-plan`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ planId: id, isActive }),
        }
      );
      if (!response.ok) throw new Error("Failed to toggle plan");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-subscription-plans"] });
      toast.success("Status do plano atualizado");
    },
    onError: () => {
      toast.error("Erro ao atualizar status do plano");
    },
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-subscriptions?action=cancel-subscription`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId }),
        }
      );
      if (!response.ok) throw new Error("Failed to cancel subscription");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-subscriptions"] });
      toast.success("Assinatura cancelada com sucesso");
      setCancelDialog({ open: false, subscription: null });
    },
    onError: () => {
      toast.error("Erro ao cancelar assinatura");
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      monthly_credits: "50",
      price: "0",
    });
  };

  const handleEditPlan = (plan: any) => {
    setFormData({
      name: plan.name,
      description: plan.description || "",
      monthly_credits: plan.monthly_credits?.toString() || "50",
      price: plan.price?.toString() || "0",
    });
    setPlanDialog({ open: true, plan, mode: "edit" });
  };

  const handleSubmitPlan = () => {
    const data = {
      name: formData.name,
      description: formData.description,
      monthly_credits: parseInt(formData.monthly_credits) || 50,
      price: parseFloat(formData.price) || 0,
    };

    if (planDialog.mode === "edit" && planDialog.plan) {
      updatePlanMutation.mutate({ id: planDialog.plan.id, data });
    } else {
      createPlanMutation.mutate(data);
    }
  };

  const totalPages = Math.ceil((subscriptions?.total || 0) / limit);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Gerenciamento de Assinaturas</h1>
        <p className="text-muted-foreground">
          Gerencie planos e assinaturas de usuários
        </p>
      </div>

      <Tabs defaultValue="plans" className="space-y-6">
        <TabsList>
          <TabsTrigger value="plans">
            <CreditCard className="h-4 w-4 mr-2" />
            Planos
          </TabsTrigger>
          <TabsTrigger value="subscriptions">
            <Users className="h-4 w-4 mr-2" />
            Assinaturas
          </TabsTrigger>
        </TabsList>

        {/* Plans Tab */}
        <TabsContent value="plans" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Planos de Assinatura</CardTitle>
              <Button
                onClick={() => {
                  resetForm();
                  setPlanDialog({ open: true, plan: null, mode: "create" });
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Plano
              </Button>
            </CardHeader>
            <CardContent>
              {plansLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                  ))}
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Créditos/Mês</TableHead>
                        <TableHead>Preço</TableHead>
                        <TableHead>Assinantes</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[120px]">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plans?.map((plan: any) => (
                        <TableRow key={plan.id}>
                          <TableCell className="font-medium">
                            {plan.name}
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {plan.description || "-"}
                          </TableCell>
                          <TableCell>{plan.monthly_credits}</TableCell>
                          <TableCell>
                            {plan.price > 0
                              ? `R$ ${plan.price.toFixed(2)}`
                              : "Grátis"}
                          </TableCell>
                          <TableCell>{plan.subscribers_count || 0}</TableCell>
                          <TableCell>
                            <Badge
                              variant={plan.is_active ? "default" : "secondary"}
                              className={
                                plan.is_active
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-800"
                              }
                            >
                              {plan.is_active ? "Ativo" : "Inativo"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEditPlan(plan)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  togglePlanMutation.mutate({
                                    id: plan.id,
                                    isActive: !plan.is_active,
                                  })
                                }
                              >
                                {plan.is_active ? (
                                  <ToggleRight className="h-4 w-4 text-green-600" />
                                ) : (
                                  <ToggleLeft className="h-4 w-4 text-gray-400" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {plans?.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8">
                            <p className="text-muted-foreground">
                              Nenhum plano cadastrado
                            </p>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assinaturas de Usuários ({subscriptions?.total || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {subscriptionsLoading ? (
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
                          <TableHead>Plano</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Início</TableHead>
                          <TableHead>Próx. Cobrança</TableHead>
                          <TableHead className="w-[100px]">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {subscriptions?.subscriptions?.map((sub: any) => (
                          <TableRow key={sub.id}>
                            <TableCell>
                              <div>
                                <Link
                                  to={`/admin/users/${sub.user_id}`}
                                  className="font-medium hover:underline"
                                >
                                  {sub.user?.full_name || "Sem nome"}
                                </Link>
                                <p className="text-sm text-muted-foreground">
                                  {sub.user?.email}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>{sub.plan?.name || "-"}</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  sub.status === "active"
                                    ? "default"
                                    : "secondary"
                                }
                                className={
                                  sub.status === "active"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                                }
                              >
                                {sub.status === "active"
                                  ? "Ativo"
                                  : sub.status === "cancelled"
                                  ? "Cancelado"
                                  : sub.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {sub.start_date
                                ? format(
                                    new Date(sub.start_date),
                                    "dd/MM/yyyy",
                                    { locale: ptBR }
                                  )
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {sub.next_billing_date
                                ? format(
                                    new Date(sub.next_billing_date),
                                    "dd/MM/yyyy",
                                    { locale: ptBR }
                                  )
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {sub.status === "active" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-600"
                                  onClick={() =>
                                    setCancelDialog({ open: true, subscription: sub })
                                  }
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        {subscriptions?.subscriptions?.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-8">
                              <p className="text-muted-foreground">
                                Nenhuma assinatura encontrada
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
                          onClick={() =>
                            setPage((p) => Math.min(totalPages, p + 1))
                          }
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
        </TabsContent>
      </Tabs>

      {/* Plan Dialog */}
      <Dialog
        open={planDialog.open}
        onOpenChange={(open) =>
          setPlanDialog((prev) => ({ ...prev, open }))
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {planDialog.mode === "edit" ? "Editar Plano" : "Novo Plano"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome</label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Nome do plano"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Descrição</label>
              <Textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Descrição do plano"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Créditos/Mês</label>
                <Input
                  type="number"
                  value={formData.monthly_credits}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      monthly_credits: e.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">Preço (R$)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, price: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setPlanDialog({ open: false, plan: null, mode: "create" })
              }
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmitPlan}
              disabled={
                !formData.name ||
                createPlanMutation.isPending ||
                updatePlanMutation.isPending
              }
            >
              {planDialog.mode === "edit" ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Subscription Dialog */}
      <AdminActionDialog
        open={cancelDialog.open}
        onOpenChange={(open) =>
          setCancelDialog((prev) => ({ ...prev, open }))
        }
        title="Cancelar Assinatura"
        description={`Tem certeza que deseja cancelar a assinatura de ${cancelDialog.subscription?.user?.full_name || cancelDialog.subscription?.user?.email}?`}
        confirmLabel="Cancelar Assinatura"
        onConfirm={() =>
          cancelSubscriptionMutation.mutate(cancelDialog.subscription.user_id)
        }
        isLoading={cancelSubscriptionMutation.isPending}
        variant="destructive"
      />
    </div>
  );
}
