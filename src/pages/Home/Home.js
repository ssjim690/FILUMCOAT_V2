import { useCallback, useEffect, useRef, useState } from "react";

export function useHomeCarousel() {
  const trackRef = useRef(null);

  const [carousel, setCarousel] = useState({
    page: 0,
    pages: 1,
    atStart: false,
    atEnd: false,
  });

  const updateCarousel = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const { scrollLeft, scrollWidth, clientWidth } = track;

    // Tenemos dos copias de PRODUCTS
    const originalWidth = scrollWidth / 2;

    const pages = Math.max(
      1,
      Math.ceil((originalWidth - 2) / clientWidth)
    );

    /*
     * Si pasamos a la segunda copia,
     * mantenemos la misma posición pero
     * dentro de la primera copia.
     */
    if (scrollLeft >= originalWidth) {
      track.scrollLeft = scrollLeft - originalWidth;
      return;
    }

    const page = Math.min(
      pages - 1,
      Math.round(scrollLeft / clientWidth)
    );

    setCarousel({
      page,
      pages,
      atStart: false,
      atEnd: false,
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

      const originalWidth = scrollWidth / 2;

      /*
       * Calculamos la siguiente posición.
       */
      const nextPosition = scrollLeft + clientWidth;

      /*
       * Si la siguiente posición entra en la segunda copia,
       * hacemos primero el salto invisible a la primera copia.
       */
      if (nextPosition >= originalWidth) {
        const equivalentPosition =
          nextPosition - originalWidth;

        track.scrollLeft = equivalentPosition;

        /*
         * Después continuamos normalmente.
         */
        track.scrollBy({
          left: clientWidth,
          behavior: "smooth",
        });

        return;
      }

      track.scrollBy({
        left: clientWidth,
        behavior: "smooth",
      });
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

    const { scrollLeft, scrollWidth, clientWidth } = track;

    const originalWidth = scrollWidth / 2;

    /*
     * SIGUIENTE
     */
    if (direction > 0) {
      const nextPosition = scrollLeft + clientWidth;

      if (nextPosition >= originalWidth) {
        track.scrollLeft = nextPosition - originalWidth;

        track.scrollBy({
          left: clientWidth,
          behavior: reduceMotion ? "auto" : "smooth",
        });

        return;
      }
    }

    /*
     * ANTERIOR
     */
    if (direction < 0 && scrollLeft <= 2) {
      track.scrollLeft = originalWidth;

      track.scrollBy({
        left: -clientWidth,
        behavior: reduceMotion ? "auto" : "smooth",
      });

      return;
    }

    track.scrollBy({
      left: direction * clientWidth,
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