import { useRef, useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

// ByView home "shelf": a titled horizontal row of cards with arrow buttons.
// Cards are passed as children so every row keeps using MediaCard.
export default function ShelfRow({ title, children }) {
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
    <section className="section shelf">
      <div className="shelf-head">
        <h2 className="section-title">{title}</h2>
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
        {children}
      </div>
    </section>
  );
}
