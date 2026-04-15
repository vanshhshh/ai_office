import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-[12px] text-sm font-semibold tracking-[0.01em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))/0.6] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(var(--accent)))] text-[hsl(var(--primary-foreground))] shadow-[0_12px_26px_rgba(14,165,233,0.3)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0',
        secondary:
          'border border-[hsl(var(--border))/0.95] bg-white/85 text-[hsl(var(--secondary-foreground))] shadow-[0_8px_20px_rgba(15,23,42,0.07)] hover:-translate-y-0.5 hover:bg-white active:translate-y-0',
        outline:
          'border border-[hsl(var(--border))/0.95] bg-white/58 text-[hsl(var(--foreground))] shadow-[0_8px_18px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:bg-white/82 active:translate-y-0',
        ghost: 'bg-transparent text-[hsl(var(--muted-foreground))] hover:bg-white/65 hover:text-[hsl(var(--foreground))]',
        destructive: 'bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))]'
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-[10px] px-3',
        lg: 'h-11 rounded-[12px] px-6',
        icon: 'h-10 w-10'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };
