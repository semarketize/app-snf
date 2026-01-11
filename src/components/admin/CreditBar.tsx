import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface CreditBarProps {
  current: number;
  total: number;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const CreditBar = ({
  current,
  total,
  showLabel = true,
  size = "md",
  className,
}: CreditBarProps) => {
  const percentage = total > 0 ? (current / total) * 100 : 0;

  const getColor = () => {
    if (percentage >= 50) return "bg-green-500";
    if (percentage >= 25) return "bg-yellow-500";
    return "bg-red-500";
  };

  const sizeClasses = {
    sm: "h-1.5",
    md: "h-2",
    lg: "h-3",
  };

  return (
    <div className={cn("space-y-1", className)}>
      {showLabel && (
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">
            {current} / {total} créditos
          </span>
          <span className="font-medium">{Math.round(percentage)}%</span>
        </div>
      )}
      <div className={cn("w-full bg-gray-200 rounded-full overflow-hidden", sizeClasses[size])}>
        <div
          className={cn("h-full rounded-full transition-all duration-300", getColor())}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
