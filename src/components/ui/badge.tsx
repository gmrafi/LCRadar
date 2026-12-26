import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#2273c3]/30 bg-[#ecf3fa] text-[#2273c3]',
        secondary: 'border-[#d3d9de] bg-[#f3f5f6] text-[#151f28]',
        safe: 'border-[#1f7a5c]/30 bg-[#ebf4f0] text-[#1f7a5c]',
        watchlist: 'border-[#f59f0a]/40 bg-[#fef6e7] text-[#9a6200]',
        breach: 'border-[#dc2828]/35 bg-[#fdecec] text-[#b91c1c]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
