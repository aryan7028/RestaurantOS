"use client";

// Switches between light and dark, and remembers the choice on this device.
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const current = root.dataset.theme ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private browsing can block storage. The theme still changes for this visit.
    }
  }
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark theme" className="theme-toggle">
      <span className="dark-only">Light theme</span>
      <span className="light-only">Dark theme</span>
    </button>
  );
}
