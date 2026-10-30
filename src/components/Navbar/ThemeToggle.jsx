import { useEffect, useState } from "react";
import { MoonStarsFill, SunFill } from "react-bootstrap-icons";
import "./ThemeToggle.css";

const THEME_KEY = "app-theme";

function getInitialTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className={`theme-toggle ${isDark ? "theme-toggle-dark" : "theme-toggle-light"}`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      aria-pressed={isDark}
      title={isDark ? "Tema oscuro" : "Tema claro"}
    >
      <span className="theme-toggle-thumb">{isDark ? <MoonStarsFill /> : <SunFill />}</span>
    </button>
  );
}
