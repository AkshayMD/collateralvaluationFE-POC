import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/shared/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-[#003563] text-white shadow-sm hover:bg-[#002d52] focus-visible:outline-[#003563]',
        secondary:
          'border border-slate-200 bg-white text-[#003563] shadow-sm hover:bg-slate-50 focus-visible:outline-slate-400',
        destructive: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-red-600',
        success: 'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-emerald-700',
        /** Muted green — row actions (approve) */
        successSoft:
          'border border-emerald-200 bg-white text-emerald-800 shadow-sm hover:bg-emerald-50 focus-visible:outline-emerald-500',
        /** Muted red — row actions (reject) */
        destructiveSoft:
          'border border-red-200 bg-white text-red-800 shadow-sm hover:bg-red-50 focus-visible:outline-red-500',
        outline:
          'border border-slate-200 bg-white text-[#003563] shadow-sm hover:bg-slate-50 focus-visible:outline-slate-400',
        ghost: 'text-[#003563] hover:bg-slate-100 focus-visible:outline-slate-400',
        link: 'text-[#003563] underline-offset-4 hover:underline focus-visible:outline-[#003563]',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs font-semibold',
        lg: 'h-10 rounded-lg px-6',
        icon: 'h-9 w-9 shrink-0 p-0',
        'icon-sm': 'h-8 min-w-[2rem] px-2 text-xs font-semibold',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        type={asChild ? undefined : type ?? 'button'}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
