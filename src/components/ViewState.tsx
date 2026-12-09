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
import { categories, type ToolCategoryId } from "../data/tools";

const toolCategoryIds = new Set<string>(categories.map((category) => category.id));

function readCategory(search: string): ToolCategoryId | null {
  const value = new URLSearchParams(search).get("category");
  return value && toolCategoryIds.has(value) ? (value as ToolCategoryId) : null;
}

/**
 * Internal view intents let the header and directory tabs switch what is
 * rendered without touching the browser URL. Each intent is tied to the router
 * location key that produced it, so normal navigation always wins.
 */
export type ViewIntent =
  | { type: "tools"; atKey: string }
  | { type: "home"; section: string | null; atKey: string };

type ViewStateValue = {
  view: ViewIntent | null;
  toolsCategory: ToolCategoryId | null;
  openTools: (category?: ToolCategoryId | null) => void;
  selectToolsCategory: (category: ToolCategoryId | null) => void;
  openHomeSection: (section?: string | null) => void;
  clearView: () => void;
};

const ViewStateContext = createContext<ViewStateValue | null>(null);

export function ViewStateProvider({ children }: { children: ReactNode }) {
  const { key, search } = useLocation();
  const [view, setView] = useState<ViewIntent | null>(null);
  const [toolsCategory, setToolsCategory] = useState<ToolCategoryId | null>(() =>
    readCategory(search),
  );

  // Any real navigation (including same-path links) resets the internal view
  // and re-seeds the category from the URL for deep links.
  useEffect(() => {
    setView(null);
    setToolsCategory(readCategory(search));
  }, [key, search]);

  const openTools = useCallback(
    (category: ToolCategoryId | null = null) => {
      setToolsCategory(category);
      setView({ type: "tools", atKey: key });
    },
    [key],
  );

  const selectToolsCategory = useCallback((category: ToolCategoryId | null) => {
    setToolsCategory(category);
  }, []);

  const openHomeSection = useCallback(
    (section: string | null = null) => {
      setView({ type: "home", section, atKey: key });
    },
    [key],
  );

  const clearView = useCallback(() => setView(null), []);

  const value = useMemo(
    () => ({
      view,
      toolsCategory,
      openTools,
      selectToolsCategory,
      openHomeSection,
      clearView,
    }),
    [view, toolsCategory, openTools, selectToolsCategory, openHomeSection, clearView],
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
