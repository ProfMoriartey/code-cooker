import { CircleAlert, CircleCheck } from "lucide-react";
import { cn } from "~/lib/utils";

type FeedbackDisplayProps = {
  message: string | null;
  isError: boolean;
  className?: string;
};

export default function FeedbackDisplay({ message, isError, className }: FeedbackDisplayProps) {
  if (!message) return null;
  const Icon = isError ? CircleAlert : CircleCheck;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm",
        isError ? "bg-danger-wash text-danger" : "bg-route-wash text-route-deep",
        className,
      )}
    >
      <Icon className="mt-px size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
