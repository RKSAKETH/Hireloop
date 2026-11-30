import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Label, control, hint and error message, wired together for screen readers. */
export function Field({
  id,
  label,
  hint,
  errors,
  optional = false,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  errors?: string[];
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="text-muted-foreground font-normal">(optional)</span>}
      </Label>
      {children}
      {hint && !errors?.length && <p className="text-muted-foreground text-xs">{hint}</p>}
      {errors?.length ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
