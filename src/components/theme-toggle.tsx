"use client";

import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Appearance</span>
      <select
        className="rounded-md border border-input bg-background px-2 py-1 text-sm"
        value={theme ?? "system"}
        onChange={(e) => setTheme(e.target.value)}
        aria-label="Theme"
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
