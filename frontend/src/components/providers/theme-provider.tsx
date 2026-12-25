"use client";

import {
  ThemeProviderContext,
  type ResolvedTheme,
  type Theme,
  type Skin,
} from "@/hooks/useTheme";
import { useEffect, useState, useMemo, useRef } from "react";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  defaultSkin?: Skin;
  storageKey?: string;
  skinStorageKey?: string;
};

export function ThemeProvider({
  children,
  defaultTheme = "system",
  defaultSkin = "obsidian",
  storageKey = "soundwave-ui-mode",
  skinStorageKey = "soundwave-ui-skin",
  ...props
}: ThemeProviderProps) {
  // 1. Khởi tạo state an toàn cho SSR (Tránh lỗi Hydration)
  const [theme, setTheme] = useState<Theme>(defaultTheme);
  const [skin, setSkin] = useState<Skin>(defaultSkin);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(
    defaultTheme === "light" ? "light" : "dark",
  );
  const [isMounted, setIsMounted] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      document.documentElement.classList.remove("theme-transitioning");
    };
  }, []);

  // 2. Load dữ liệu từ localStorage sau khi Component đã mount (Client-side)
  useEffect(() => {
    const savedTheme = localStorage.getItem(storageKey) as Theme;
    const savedSkin = localStorage.getItem(skinStorageKey) as Skin;

    if (savedTheme) setTheme(savedTheme);
    if (savedSkin) setSkin(savedSkin);

    setIsMounted(true);
  }, [storageKey, skinStorageKey]);

  // 3. Effect xử lý DOM — Tối ưu hóa việc cập nhật Class & Attribute
  useEffect(() => {
    if (!isMounted) return;

    const root = window.document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = () => {
      const resolved: ResolvedTheme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;

      root.classList.remove("light", "dark");
      root.classList.add(resolved);
      root.setAttribute("data-theme", skin);
      root.style.colorScheme = theme === "system" ? "light dark" : theme;
      setResolvedTheme(resolved);
    };

    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, skin, isMounted]);

  // 4. Memoize value để tránh re-render Provider vô ích
  const value = useMemo(() => {
    const triggerThemeTransition = () => {
      const root = window.document.documentElement;
      root.classList.add("theme-transitioning");
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = window.setTimeout(() => {
        root.classList.remove("theme-transitioning");
        transitionTimerRef.current = null;
      }, 420);
    };

    return {
      theme,
      resolvedTheme,
      skin,
      setTheme: (t: Theme) => {
        triggerThemeTransition();
        localStorage.setItem(storageKey, t);
        setTheme(t);
      },
      setSkin: (s: Skin) => {
        triggerThemeTransition();
        localStorage.setItem(skinStorageKey, s);
        setSkin(s);
      },
    };
  }, [theme, resolvedTheme, skin, storageKey, skinStorageKey]);

  // 5. Ngăn chặn Flash bằng cách return null hoặc một Fragment trong lúc chờ mount
  // (Nếu bạn dùng Next.js, điều này cực kỳ quan trọng)
  if (!isMounted) {
    return <>{children}</>;
  }

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}
