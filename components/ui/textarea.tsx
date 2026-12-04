import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, rows = 4, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="text-small font-medium text-slate-700 dark:text-slate-200 ml-1 select-none"
          >
            {label}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          rows={rows}
          className={cn(
            "w-full p-4 rounded-[20px] text-body text-[#121218] dark:text-white",
            "bg-white/70 dark:bg-[#161620]/[0.58] backdrop-blur-md border border-white/65 dark:border-white/[0.14]",
            "shadow-xs placeholder:text-slate-500 dark:placeholder:text-slate-400",
            "outline-none transition-all duration-200 resize-none",
            "focus:border-[#1E1E22] focus:ring-2 focus:ring-[#1E1E22]/10 dark:focus:border-white dark:focus:ring-white/10",
            error && "border-[#E0605E] focus:border-[#E0605E]",
            className
          )}
          {...props}
        />
        {error ? (
          <span className="text-caption text-[#E0605E] ml-2 font-medium">{error}</span>
        ) : helperText ? (
          <span className="text-caption text-slate-600 dark:text-slate-300 ml-2">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
