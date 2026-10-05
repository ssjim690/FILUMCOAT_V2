import { useCallback, useEffect, useRef, useState } from "react";

export function useHomeCarousel() {
  const trackRef = useRef(null);

  const [carousel, setCarousel] = useState({
    page: 0,
    pages: 1,
    atStart: true,
    atEnd: true,
  });

  const updateCarousel = useCallback(() => {
    const track = trackRef.current;

    if (!track) return;

    const { scrollLeft, scrollWidth, clientWidth } = track;

    const pages = Math.max(
      1,
      Math.ceil((scrollWidth - 2) / clientWidth)
    );

    const atStart = scrollLeft <= 2;

    const atEnd =
      scrollLeft + clientWidth >= scrollWidth - 2;

    const page = atEnd
      ? pages - 1
      : Math.round(scrollLeft / clientWidth);

    setCarousel({
      page,
      pages,
      atStart,
      atEnd,
    });
  }, []);

  useEffect(() => {
    updateCarousel();

    window.addEventListener("resize", updateCarousel);

    return () => {
      window.removeEventListener("resize", updateCarousel);
    };
  }, [updateCarousel]);

  useEffect(() => {
    const track = trackRef.current;

    if (!track) return;

    const reduceMotion = window
      .matchMedia("(prefers-reduced-motion: reduce)")
      .matches;

    if (reduceMotion) return;

    const interval = setInterval(() => {
      const { scrollLeft, scrollWidth, clientWidth } = track;

      const atEnd =
        scrollLeft + clientWidth >= scrollWidth - 2;

      if (atEnd) {
        track.scrollTo({
          left: 0,
          behavior: "smooth",
        });
      } else {
        track.scrollBy({
          left: clientWidth,
          behavior: "smooth",
        });
      }
    }, 4000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const scrollCatalog = (direction) => {
    const track = trackRef.current;

    if (!track) return;

    const reduceMotion = window
      .matchMedia("(prefers-reduced-motion: reduce)")
      .matches;

    track.scrollBy({
      left: direction * track.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return {
    trackRef,
    carousel,
    updateCarousel,
    scrollCatalog,
  };
}