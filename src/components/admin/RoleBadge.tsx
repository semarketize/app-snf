import { Badge } from "@/components/ui/badge";
import { Shield, ShieldCheck, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoleBadgeProps {
  role: "super_admin" | "admin" | "user" | string;
  className?: string;
}

const roleConfig = {
  super_admin: {
    label: "Super Admin",
    icon: ShieldCheck,
    className: "bg-red-100 text-red-800 hover:bg-red-100",
  },
  admin: {
    label: "Admin",
    icon: Shield,
    className: "bg-purple-100 text-purple-800 hover:bg-purple-100",
  },
  user: {
    label: "Usuário",
    icon: User,
    className: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  },
};

export const RoleBadge = ({ role, className }: RoleBadgeProps) => {
  const config = roleConfig[role as keyof typeof roleConfig] || roleConfig.user;
  const Icon = config.icon;

  return (
    <Badge variant="secondary" className={cn(config.className, className)}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </Badge>
  );
};
