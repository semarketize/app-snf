import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Coins, ShoppingCart } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface InsufficientCreditsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditType: string;
}

export default function InsufficientCreditsDialog({
  open,
  onOpenChange,
  creditType,
}: InsufficientCreditsDialogProps) {
  const navigate = useNavigate();

  const getLabel = (type: string) => {
    const labels: Record<string, string> = {
      'plano_marketing': 'Planos de Marketing',
      'avaliacao_instagram': 'Avaliações do Instagram',
      'campanha_vse': 'Campanhas VSE'
    };
    return labels[type] || 'este recurso';
  };

  const handleBuyCredits = () => {
    onOpenChange(false);
    navigate('/comprar-creditos');
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Coins className="h-6 w-6 text-primary" />
            <AlertDialogTitle>Créditos Insuficientes</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="space-y-2">
            <p>
              Você atingiu o limite mensal de <strong>{getLabel(creditType)}</strong>.
            </p>
            <p>
              Compre mais créditos para continuar usando este recurso ou aguarde o próximo ciclo mensal quando seus créditos serão renovados automaticamente.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Fechar</AlertDialogCancel>
          <AlertDialogAction onClick={handleBuyCredits} className="gap-2">
            <ShoppingCart className="h-4 w-4" />
            Comprar Créditos
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
