import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface UserStatusBadgeProps {
  isActive: boolean;
  className?: string;
}

export const UserStatusBadge = ({ isActive, className }: UserStatusBadgeProps) => {
  return (
    <Badge
      variant={isActive ? "default" : "secondary"}
      className={cn(
        isActive
          ? "bg-green-100 text-green-800 hover:bg-green-100"
          : "bg-gray-100 text-gray-800 hover:bg-gray-100",
        className
      )}
    >
      {isActive ? "Ativo" : "Inativo"}
    </Badge>
  );
};
