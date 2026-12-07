import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { imgUrl } from "../utils/api";
import { storage } from "../utils/storage";
import { useSeasonalEvent } from "../components/seasonalEvents.jsx";
import {
  StreambertLogo,
  HomeIcon,
  SearchIcon,
  LibraryIcon,
  FilmIcon,
  SettingsIcon,
  DownloadsQueueIcon,
  QuitIcon,
  BackIcon,
  HelpIcon,
  SidebarToggleIcon,
} from "./Icons";

// ByView sidebar: wide by default (icon + label), collapsible to an icon rail.
// The collapsed state lives on <html data-sidebar="collapsed"> so the
// --sidebar width (and everything offset by it) follows in CSS.
const COLLAPSED_KEY = "sidebarCollapsed";
// Below this window width the sidebar always shows as the icon rail.
const NARROW_QUERY = "(max-width: 940px)";

function applyCollapsed(collapsed) {
  if (collapsed) {
    document.documentElement.setAttribute("data-sidebar", "collapsed");
  } else {
    document.documentElement.removeAttribute("data-sidebar");
  }
}

export default function Sidebar({
  page,
  onNavigate,
  onSearch,
  savedList,
  activeDownloads,
  onReorderSaved,
  onRemoveSaved,
  canGoBack,
  onBack,
  onShowShortcuts,
}) {
  const { t } = useTranslation();
  const [dragOver, setDragOver] = useState(null);
  const dragItem = useRef(null);
  const dragNode = useRef(null);
  const seasonalEvent = useSeasonalEvent();

  const [collapsed, setCollapsed] = useState(() => !!storage.get(COLLAPSED_KEY));
  const [narrow, setNarrow] = useState(
    () => window.matchMedia?.(NARROW_QUERY).matches ?? false,
  );
  const [tooltip, setTooltip] = useState(null); // { title, y }
  const [contextMenu, setContextMenu] = useState(null); // { item, x, y }

  useEffect(() => {
    const mq = window.matchMedia?.(NARROW_QUERY);
    if (!mq) return;
    const onChange = (e) => setNarrow(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    applyCollapsed(collapsed || narrow);
  }, [collapsed, narrow]);

  const toggleCollapsed = () => {
    setTooltip(null);
    setCollapsed((c) => {
      storage.set(COLLAPSED_KEY, !c);
      return !c;
    });
  };

  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("contextmenu", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("contextmenu", close);
    };
  }, []);

  const handleContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    setTooltip(null);
    setContextMenu({ item, x: e.clientX, y: e.clientY });
  };

  const handleDragStart = (e, index) => {
    dragItem.current = index;
    dragNode.current = e.currentTarget;
    setTimeout(() => {
      if (dragNode.current) dragNode.current.style.opacity = "0.4";
    }, 0);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    if (dragNode.current) dragNode.current.style.opacity = "1";
    dragItem.current = null;
    dragNode.current = null;
    setDragOver(null);
  };

  const handleDragEnter = (e, index) => {
    if (dragItem.current === index) return;
    setDragOver(index);
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    const fromIndex = dragItem.current;
    if (fromIndex === null || fromIndex === dropIndex) return;

    const newList = [...savedList];
    const [moved] = newList.splice(fromIndex, 1);
    newList.splice(dropIndex, 0, moved);

    const newOrder = newList.map((item) => `${item.media_type}_${item.id}`);
    onReorderSaved(newOrder);
    setDragOver(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  // Titles of saved items only need a floating tooltip when the rail is
  // collapsed (or the window is narrow); in the wide sidebar the title is
  // already written next to the poster.
  const handleMouseEnter = (e, title) => {
    const label = e.currentTarget.querySelector(".saved-thumb-text");
    if (label && label.offsetWidth > 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ title, y: rect.top + rect.height / 2 });
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div
          className="sidebar-logo"
          onClick={() => onNavigate("home")}
          title="ByView"
        >
          <span className="sidebar-logo-mark">
            <StreambertLogo />
            {seasonalEvent && seasonalEvent.render()}
          </span>
          <span className="sidebar-wordmark">ByView</span>
        </div>
        <button
          className="sidebar-collapse"
          onClick={toggleCollapsed}
          hidden={narrow}
          title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
          aria-label={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
        >
          <SidebarToggleIcon />
        </button>
      </div>

      <button className="sidebar-search" onClick={onSearch}>
        <SearchIcon />
        <span className="sidebar-label">{t("sidebar.search")}</span>
        <kbd>Ctrl F</kbd>
        <span className="tooltip">{t("sidebar.search")} (Ctrl+F)</span>
      </button>

      <nav className="sidebar-nav">
        {canGoBack && (
          <SideBtn
            onClick={onBack}
            icon={<BackIcon />}
            label={t("sidebar.back")}
            hint="Ctrl+Z"
          />
        )}
        <SideBtn
          active={page === "home"}
          onClick={() => onNavigate("home")}
          icon={<HomeIcon />}
          label={t("sidebar.home")}
        />
        <SideBtn
          active={page === "history"}
          onClick={() => onNavigate("history")}
          icon={<LibraryIcon />}
          label={t("sidebar.library")}
        />
        <SideBtn
          active={page === "downloads"}
          onClick={() => onNavigate("downloads")}
          icon={<DownloadsQueueIcon />}
          label={t("sidebar.downloads")}
          badge={activeDownloads > 0 ? activeDownloads : null}
        />
      </nav>

      <div className="sidebar-section-title">
        <span>{t("sidebar.myList")}</span>
        {savedList.length > 0 && (
          <span className="sidebar-count">{savedList.length}</span>
        )}
      </div>

      <div className="sidebar-saved">
        {savedList.length === 0 && (
          <div className="sidebar-empty">{t("sidebar.emptyList")}</div>
        )}
        {savedList.map((item, index) => {
          const key = `${item.media_type}_${item.id}`;
          const title = item.title || item.name;
          const year = (item.release_date || item.first_air_date || "").slice(
            0,
            4,
          );
          const kind =
            item.media_type === "tv" ? t("common.series") : t("common.movie");
          return (
            <div
              key={key}
              className={`saved-thumb${dragOver === index ? " drag-over" : ""}`}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragEnd={handleDragEnd}
              onDragEnter={(e) => handleDragEnter(e, index)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, index)}
              onClick={() =>
                onNavigate(item.media_type === "tv" ? "tv" : "movie", item)
              }
              onContextMenu={(e) => handleContextMenu(e, item)}
              onMouseEnter={(e) => handleMouseEnter(e, title)}
              onMouseLeave={handleMouseLeave}
              style={{ cursor: "grab" }}
            >
              <span className="saved-thumb-img">
                {item.poster_path ? (
                  <img src={imgUrl(item.poster_path, "w200")} alt={title} />
                ) : (
                  <span className="no-img">
                    <FilmIcon />
                  </span>
                )}
              </span>
              <span className="saved-thumb-text">
                <span className="saved-thumb-title">{title}</span>
                <span className="saved-thumb-meta">
                  {year ? `${year} · ${kind}` : kind}
                </span>
              </span>
              {dragOver === index && <span className="saved-thumb-drop" />}
            </div>
          );
        })}
      </div>

      {tooltip && (
        <div className="saved-thumb-tooltip" style={{ top: tooltip.y }}>
          {tooltip.title}
        </div>
      )}

      {contextMenu && (
        <div
          className="sidebar-context-menu"
          style={{
            position: "fixed",
            top: contextMenu.y,
            left: contextMenu.x,
            zIndex: 9999,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="sidebar-context-menu-item"
            onClick={() => {
              onRemoveSaved && onRemoveSaved(contextMenu.item);
              setContextMenu(null);
            }}
          >
            {t("sidebar.remove")}
          </div>
        </div>
      )}

      <div className="sidebar-bottom">
        <SideBtn
          onClick={onShowShortcuts}
          icon={<HelpIcon />}
          label={t("sidebar.help")}
          hint="?"
        />
        <SideBtn
          active={page === "settings"}
          onClick={() => onNavigate("settings")}
          icon={<SettingsIcon />}
          label={t("sidebar.settings")}
        />
        <SideBtn
          className="sidebar-btn--quit"
          onClick={() => window.electron?.quitApp?.()}
          icon={<QuitIcon />}
          label={t("sidebar.quit")}
        />
      </div>
    </aside>
  );
}

function SideBtn({ active, onClick, icon, label, hint, badge, className }) {
  return (
    <button
      className={`sidebar-btn${active ? " active" : ""}${className ? ` ${className}` : ""}`}
      onClick={onClick}
    >
      {icon}
      <span className="sidebar-label">{label}</span>
      {hint && <kbd className="sidebar-hint">{hint}</kbd>}
      {badge && <span className="sidebar-badge">{badge}</span>}
      <span className="tooltip">
        {label}
        {hint ? ` (${hint})` : ""}
      </span>
    </button>
  );
}
