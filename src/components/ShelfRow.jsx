import { useRef, useState, useEffect, useCallback, Children } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

// ByView home "shelf": a titled horizontal row of cards with arrow buttons.
// Cards are passed as children so every row keeps using MediaCard.
// `icon` is a small 3D picture shown before the title; `ranked` turns the row
// into a "Top 10" with big numbers next to each card.
export default function ShelfRow({ title, icon, badge, ranked = false, children }) {
  const { t } = useTranslation();
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, children]);

  const scroll = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <section
      className={`section shelf${icon ? " shelf--icon" : ""}${ranked ? " shelf--ranked" : ""}`}
    >
      <div className="shelf-head">
        <h2 className="section-title">
          {icon && <img className="shelf-icon" src={icon} alt="" draggable="false" />}
          <span>{title}</span>
          {badge && <span className="shelf-badge">{badge}</span>}
        </h2>
        <div className="shelf-arrows">
          <button
            className="shelf-arrow"
            onClick={() => scroll(-1)}
            disabled={edges.start}
            aria-label={t("home.scrollLeft")}
          >
            <ChevronLeftIcon size={18} />
          </button>
          <button
            className="shelf-arrow"
            onClick={() => scroll(1)}
            disabled={edges.end}
            aria-label={t("home.scrollRight")}
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>
      <div
        className={`shelf-track${edges.start ? "" : " shelf-track--fade-start"}${edges.end ? "" : " shelf-track--fade-end"}`}
        ref={trackRef}
        onScroll={update}
      >
        {ranked
          ? Children.toArray(children).map((child, i) => (
              <div className="shelf-rank" key={child.key ?? i}>
                <span className="shelf-rank-num" aria-hidden="true">
                  {i + 1}
                </span>
                {child}
              </div>
            ))
          : children}
      </div>
    </section>
  );
}
