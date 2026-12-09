import { useEffect } from "react";
import { BrowserRouter, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ToastProvider } from "./components/Toast";
import { ViewStateProvider, useViewState } from "./components/ViewState";
import { HomePage } from "./pages/HomePage";
import { ToolsPage } from "./pages/ToolsPage";
import { ToolPage } from "./pages/ToolPage";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { NotFoundPage } from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Layout() {
  const location = useLocation();
  const { view, openTools } = useViewState();
  // Only honour an internal view while the router is still on the location
  // that opened it. Anything else (links, back/forward, refresh) uses routes.
  const activeView = view && view.atKey === location.key ? view : null;

  useEffect(() => {
    if (!activeView) return;
    if (activeView.type === "tools") {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    if (activeView.section) {
      const target = document.getElementById(activeView.section);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [activeView]);

  return (
    <>
      <ScrollToTop />
      <Header />
      <main id="main">
        {activeView?.type === "tools" ? (
          <ToolsPage
            controlledCategory={activeView.category}
            onCategoryChange={openTools}
          />
        ) : activeView?.type === "home" ? (
          <HomePage />
        ) : (
          <Outlet />
        )}
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <ViewStateProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="tools" element={<ToolsPage />} />
              <Route path="tools/:slug" element={<ToolPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ViewStateProvider>
      </BrowserRouter>
    </ToastProvider>
  );
}
