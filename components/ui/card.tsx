import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "glass" | "solid" | "subtle" | "liquid-glass";
  clickable?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = "glass", clickable = false, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "rounded-[28px] p-6 transition-all duration-200 relative overflow-hidden",
          variant === "liquid-glass" && [
            "liquid-glass shadow-md",
          ],
          variant === "glass" && [
            "bg-white/[0.48] dark:bg-[#14141B]/[0.44]",
            "backdrop-blur-[22px] backdrop-saturate-[165%]",
            "border border-white/65 dark:border-white/[0.14]",
            "shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.48)]",
            "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-white/80 dark:before:bg-white/20",
          ],
          variant === "solid" && [
            "bg-white/[0.62] dark:bg-[#181820]/[0.56]",
            "backdrop-blur-2xl backdrop-saturate-[160%]",
            "border border-white/65 dark:border-white/[0.14]",
            "shadow-sm dark:shadow-[0_10px_28px_rgba(0,0,0,0.42)]",
          ],
          variant === "subtle" && [
            "bg-white/[0.32] dark:bg-white/[0.04]",
            "backdrop-blur-md",
            "border border-white/45 dark:border-white/[0.08]",
          ],
          clickable && "cursor-pointer hover:shadow-md hover:scale-[1.01] active:scale-[0.99] btn-press",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";
