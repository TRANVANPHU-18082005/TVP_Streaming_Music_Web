import React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedBackground } from "@/components/AmbientBackground";

export interface AuthShellProps {
  children: React.ReactNode;
  className?: string;
  cardClassName?: string;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  children,
  className,
  cardClassName,
}) => (
  <div
    className={cn(
      "min-h-screen w-full flex items-center justify-center bg-background bg-mesh-brand text-foreground font-sans selection:bg-primary/20 overflow-hidden relative p-4 sm:p-6",
      className,
    )}
  >
    <AnimatedBackground />
    <div className="relative z-10 w-full max-w-[480px]">
      <div
        className={cn(
          "glass-frosted border border-border/60 rounded-3xl p-6 sm:p-10 shadow-elevated animate-fade-up",
          cardClassName,
        )}
      >
        {children}
      </div>
    </div>
  </div>
);

export interface AuthInputFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  icon: React.ElementType;
  label?: string;
  error?: boolean;
}

export const AuthInputField = React.forwardRef<
  HTMLInputElement,
  AuthInputFieldProps
>(({ icon: Icon, className, label, id, placeholder, error, ...props }, ref) => (
  <div className="relative group w-full">
    <div
      className={cn(
        "absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-wave-2/20 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none",
        error && "from-destructive/30 to-destructive/30 opacity-100",
      )}
    />
    <div className="relative w-full">
      <div
        className={cn(
          "absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none transition-colors duration-200",
          error
            ? "text-destructive"
            : "text-muted-foreground group-focus-within:text-primary",
        )}
      >
        <Icon className="w-4 h-4" />
      </div>
      <input
        ref={ref}
        id={id}
        placeholder={placeholder ?? label}
        className={cn(
          "w-full h-12 bg-surface-1/80 hover:bg-surface-2/80 rounded-2xl border pl-11 pr-4 outline-none placeholder:text-muted-foreground/70 text-sm font-medium text-foreground transition-[background-color,border-color,box-shadow] duration-200 backdrop-blur-sm",
          error
            ? "border-destructive/60 focus:border-destructive focus:ring-2 focus:ring-destructive/20"
            : "border-border focus:border-ring focus:ring-2 focus:ring-ring/20",
          className,
        )}
        {...props}
      />
      {error && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-destructive pointer-events-none">
          <AlertCircle className="w-4 h-4" />
        </div>
      )}
    </div>
  </div>
));
AuthInputField.displayName = "AuthInputField";
