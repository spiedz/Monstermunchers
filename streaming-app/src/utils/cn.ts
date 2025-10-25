/**
 * Utility for merging Tailwind CSS classes
 * Prevents class conflicts and merges them intelligently
 */

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
