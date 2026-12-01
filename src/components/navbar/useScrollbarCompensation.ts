"use client";

import { useLayoutEffect, useRef } from "react";

export function useScrollbarCompensation() {
  const navRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const { body, documentElement } = document;
    const probe = document.createElement("div");
    probe.style.cssText = "position: fixed; top: 0; left: 0; width: 100px; height: 100px; overflow: hidden scroll; visibility: hidden;";
    body.append(probe);

    const property = "--missing-scrollbar-width";
    const updatePadding = () => {
      const scrollbarWidth = probe.offsetWidth - probe.clientWidth;
      const occupiedWidth = window.innerWidth - documentElement.clientWidth;
      const padding = `${Math.max(0, scrollbarWidth - occupiedWidth)}px`;

      if (nav.style.getPropertyValue(property) !== padding) {
        nav.style.setProperty(property, padding);
      }
    };

    updatePadding();
    const observer = new ResizeObserver(updatePadding);
    observer.observe(documentElement);
    observer.observe(body);
    observer.observe(probe);
    window.addEventListener("resize", updatePadding);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updatePadding);
      probe.remove();
      nav.style.removeProperty(property);
    };
  }, []);

  return navRef;
}
