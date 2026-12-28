import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 min-h-11 rounded-2xl font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "primary",
        outline: "outline-btn",
        ghost: "ghost",
        destructive: "danger",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Button({
  asChild,
  variant,
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      data-slot="button"
      type={asChild ? undefined : type}
      className={twMerge(clsx(buttonVariants({ variant }), className))}
      {...props}
    />
  );
}
