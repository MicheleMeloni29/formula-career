import type { ButtonHTMLAttributes, ReactNode } from "react";

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

const variants = {
  primary:
    "border-cyan-300/70 bg-cyan-300 text-slate-950 hover:bg-cyan-200",
  secondary:
    "border-lime-300/50 bg-lime-300/10 text-lime-100 hover:bg-lime-300/20",
  danger:
    "border-rose-400/60 bg-rose-400/10 text-rose-100 hover:bg-rose-400/20",
  ghost:
    "border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.07]",
};

export function ActionButton({
  children,
  className = "",
  variant = "primary",
  type = "button",
  ...props
}: ActionButtonProps) {
  return (
    <button
      className={`inline-flex min-h-11 min-w-0 items-center justify-center whitespace-normal border px-4 py-2 text-center text-sm font-semibold uppercase leading-5 tracking-[0.08em] transition disabled:cursor-not-allowed disabled:opacity-45 sm:tracking-[0.12em] ${variants[variant]} ${className}`}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}
