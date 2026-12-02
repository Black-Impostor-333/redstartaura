"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { classNames } from "@/lib/format";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "light" | "ghost" | "line";
};

export function Button({ className, variant = "solid", type = "button", ...props }: ButtonProps) {
  const variants = {
    solid: "bg-navy text-ice hover:bg-navy-deep",
    light: "bg-ice text-navy hover:bg-white",
    ghost: "bg-transparent text-ink hover:bg-navy/5",
    line: "border border-current bg-transparent hover:bg-navy hover:text-ice",
  };
  return (
    <button
      type={type}
      className={classNames(
        "inline-flex min-h-11 items-center justify-center px-5 text-[11px] uppercase tracking-[0.22em] transition disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={classNames(
        "min-h-11 w-full border border-line bg-white px-3 text-base text-ink outline-none placeholder:text-muted/70",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={classNames("min-h-32 w-full border border-line bg-white px-3 py-3 text-base text-ink outline-none", className)}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={classNames("min-h-11 w-full border border-line bg-white px-3 text-base text-ink outline-none", className)}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[11px] uppercase tracking-[0.18em] text-muted">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/50" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,22rem)] flex-col bg-paper px-6 py-7 shadow-2xl">
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-serif text-4xl">{title}</Dialog.Title>
            <Dialog.Close className="text-[11px] uppercase tracking-[0.18em] text-muted">Close</Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Site menu</Dialog.Description>
          <div className="mt-8 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
