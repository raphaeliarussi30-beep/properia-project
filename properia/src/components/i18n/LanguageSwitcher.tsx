"use client";

import { useLanguage } from "./LanguageProvider";

const options = [
  { value: "pt", label: "Português" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
] as const;

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <>
      <select
        className="h-9 rounded-full border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 shadow-sm md:hidden"
        value={language}
        onChange={(event) => {
          setLanguage(event.target.value as typeof language);
        }}
        aria-label="Idioma"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.value === "pt" ? "🇵🇹" : option.value === "es" ? "🇪🇸" : "🇫🇷"}
          </option>
        ))}
      </select>
      <select
        className="hidden h-9 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 shadow-sm md:inline-flex"
        value={language}
        onChange={(event) => {
          setLanguage(event.target.value as typeof language);
        }}
        aria-label="Idioma"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  );
}
