/**
 * Shared UI helpers (cn for shadcn-style class merging).
 * Used across components and feature modules.
 */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
