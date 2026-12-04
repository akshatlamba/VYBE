import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: LucideIcon;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon: Icon, helperText, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-small font-medium text-slate-700 dark:text-slate-200 ml-1 select-none"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {Icon && (
            <div className="absolute left-4 pointer-events-none text-slate-500 dark:text-slate-300">
              <Icon className="w-4 h-4" strokeWidth={1.75} />
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              "w-full h-12 px-5 rounded-full text-body text-[#121218] dark:text-white",
              "bg-white/70 dark:bg-[#161620]/[0.58] backdrop-blur-md border border-white/65 dark:border-white/[0.14]",
              "shadow-xs placeholder:text-slate-500 dark:placeholder:text-slate-400",
              "outline-none transition-all duration-200",
              "focus:border-[#1E1E22] focus:ring-2 focus:ring-[#1E1E22]/10 dark:focus:border-white dark:focus:ring-white/10",
              Icon && "pl-11",
              error && "border-[#E0605E] focus:border-[#E0605E] focus:ring-[#E0605E]/10",
              className
            )}
            {...props}
          />
        </div>
        {error ? (
          <span className="text-caption text-[#E0605E] ml-2 font-medium">{error}</span>
        ) : helperText ? (
          <span className="text-caption text-slate-600 dark:text-slate-300 ml-2">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
