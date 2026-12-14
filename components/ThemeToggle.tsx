"use client";
import { useEffect, useState } from "react";

type Mode = "light" | "dark";
const systemMode = (): Mode => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => {
    setMode((document.documentElement.dataset.theme as Mode) || systemMode());
    // sem escolha salva, acompanha mudanças do sistema operacional
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => { if (!localStorage.getItem("theme")) setMode(mq.matches ? "dark" : "light"); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  function toggle() {
    const next: Mode = (mode ?? systemMode()) === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    document.documentElement.dataset.theme = next;
    setMode(next);
  }
  const label = mode === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro";
  return (
    <button type="button" className="theme" onClick={toggle} aria-label={label} title={label} suppressHydrationWarning>
      {mode === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
