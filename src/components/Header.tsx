import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Command, Menu, Search, X } from "lucide-react";
import { Brand } from "./Brand";
import { SearchDialog } from "./SearchDialog";
import { useViewState } from "./ViewState";
import { categories } from "../data/tools";
import { cn } from "../lib/utils";

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { view, toolsCategory, openTools, openHomeSection } = useViewState();

  const activeView = view && view.atKey === location.key ? view : null;
  const onToolsRoute =
    location.pathname === "/tools" || location.pathname.startsWith("/tools/");

  const activeCategory = activeView
    ? activeView.type === "tools"
      ? toolsCategory
      : null
    : location.pathname === "/tools"
      ? toolsCategory
      : null;

  const allToolsActive = activeView
    ? activeView.type === "tools" && !toolsCategory
    : location.pathname === "/tools"
      ? !toolsCategory
      : onToolsRoute;
  const imagesActive = activeCategory === "image";
  const documentsActive = activeCategory === "document";
  const whyActive = activeView?.type === "home" && activeView.section === "direction";
  const aboutActive = location.pathname === "/about";

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const desktopQuery = window.matchMedia("(min-width: 861px)");
    const closeOnDesktop = () => {
      if (desktopQuery.matches) setMobileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    closeOnDesktop();
    window.addEventListener("keydown", onKeyDown);
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", closeOnDesktop);
    };
  }, [mobileOpen]);

  return (
    <>
      <header className={cn("site-header", scrolled && "is-scrolled")}>
        <div className="header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Primary navigation">
            <button
              type="button"
              className={cn("nav-link", allToolsActive && "is-active")}
              onClick={() => openTools()}
              aria-current={allToolsActive ? "page" : undefined}
            >
              All tools
            </button>
            <Link
              to="/about"
              className={cn("nav-link", aboutActive && "is-active")}
              aria-current={aboutActive ? "page" : undefined}
            >
              About Us
            </Link>
            <button
              type="button"
              className={cn("nav-link", imagesActive && "is-active")}
              onClick={() => openTools("image")}
              aria-current={imagesActive ? "page" : undefined}
            >
              Images
            </button>
            <button
              type="button"
              className={cn("nav-link", documentsActive && "is-active")}
              onClick={() => openTools("document")}
              aria-current={documentsActive ? "page" : undefined}
            >
              Documents
            </button>
            <button
              type="button"
              className={cn("nav-link", whyActive && "is-active")}
              onClick={() => openHomeSection("direction")}
              aria-current={whyActive ? "page" : undefined}
            >
              Why NKfyKit
            </button>
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="header-search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={16} aria-hidden="true" />
              <span>Search tools</span>
              <kbd aria-hidden="true">
                <Command size={11} />
                K
              </kbd>
            </button>
            <Link to="/tools" className="button button-primary button-sm header-cta">
              Browse tools
            </Link>
            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu-drawer"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      {mobileOpen && (
        <>
          <button
            type="button"
            className="mobile-backdrop"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="mobile-drawer" id="mobile-menu-drawer">
            <button
              type="button"
              className="mobile-search"
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen(true);
              }}
            >
              <Search size={18} />
              Search 43 tools
              <span>⌘K</span>
            </button>
            <nav className="mobile-nav" aria-label="Mobile navigation">
              <button
                type="button"
                className={cn("mobile-nav-link", allToolsActive && "is-active")}
                aria-current={allToolsActive ? "page" : undefined}
                onClick={() => {
                  openTools();
                  setMobileOpen(false);
                }}
              >
                <span>All tools</span>
                <small>43</small>
              </button>
              <Link
                to="/about"
                className={cn("mobile-nav-link", aboutActive && "is-active")}
                aria-current={aboutActive ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <span>About Us</span>
                <small>Our story</small>
              </Link>
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={cn(
                    "mobile-nav-link",
                    activeCategory === category.id && "is-active",
                  )}
                  aria-current={activeCategory === category.id ? "page" : undefined}
                  onClick={() => {
                    openTools(category.id);
                    setMobileOpen(false);
                  }}
                >
                  <span>{category.name}</span>
                  <small>{category.shortName}</small>
                </button>
              ))}
              <button
                type="button"
                className={cn("mobile-nav-link", whyActive && "is-active")}
                aria-current={whyActive ? "page" : undefined}
                onClick={() => {
                  openHomeSection("direction");
                  setMobileOpen(false);
                }}
              >
                <span>Why NKfyKit</span>
                <small>Private by design</small>
              </button>
            </nav>
            <div className="mobile-drawer-foot">
              <p>Fast, private tools for images and documents.</p>
              <button
                type="button"
                className="button button-primary button-md button-full"
                onClick={() => {
                  openTools();
                  setMobileOpen(false);
                }}
              >
                Browse all tools
              </button>
            </div>
          </div>
        </>
      )}
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
