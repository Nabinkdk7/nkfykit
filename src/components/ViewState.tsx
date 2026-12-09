import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import type { ToolCategoryId } from "../data/tools";

/**
 * Internal view intents let the header switch what is rendered without
 * touching the browser URL. Each intent is tied to the router location key
 * that produced it, so normal navigation (links, back/forward) always wins.
 */
export type ViewIntent =
  | { type: "tools"; category: ToolCategoryId | null; atKey: string }
  | { type: "home"; section: string | null; atKey: string };

type ViewStateValue = {
  view: ViewIntent | null;
  openTools: (category?: ToolCategoryId | null) => void;
  openHomeSection: (section?: string | null) => void;
  clearView: () => void;
};

const ViewStateContext = createContext<ViewStateValue | null>(null);

export function ViewStateProvider({ children }: { children: ReactNode }) {
  const { key } = useLocation();
  const [view, setView] = useState<ViewIntent | null>(null);

  // Any real navigation (including same-path links) resets the internal view.
  useEffect(() => {
    setView(null);
  }, [key]);

  const openTools = useCallback(
    (category: ToolCategoryId | null = null) => {
      setView({ type: "tools", category, atKey: key });
    },
    [key],
  );

  const openHomeSection = useCallback(
    (section: string | null = null) => {
      setView({ type: "home", section, atKey: key });
    },
    [key],
  );

  const clearView = useCallback(() => setView(null), []);

  const value = useMemo(
    () => ({ view, openTools, openHomeSection, clearView }),
    [view, openTools, openHomeSection, clearView],
  );

  return <ViewStateContext.Provider value={value}>{children}</ViewStateContext.Provider>;
}

export function useViewState() {
  const context = useContext(ViewStateContext);
  if (!context) {
    throw new Error("useViewState must be used within a ViewStateProvider");
  }
  return context;
}
