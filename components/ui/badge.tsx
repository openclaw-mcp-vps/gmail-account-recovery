import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        neutral: "border-[#30363d] bg-[#161b22] text-[#9da7b3]",
        info: "border-[#1f6feb] bg-[#0d223a] text-[#58a6ff]",
        success: "border-[#238636] bg-[#0f2e1e] text-[#3fb950]",
        warning: "border-[#9e6a03] bg-[#2d2100] text-[#d29922]",
        danger: "border-[#da3633] bg-[#2f1618] text-[#f85149]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge };
