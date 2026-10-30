import { useCallback, useEffect, useRef, useState } from "react";

function getLoopWidth(track) {
  if (!track || track.children.length < 2) return 0;

  const middleIndex = Math.floor(track.children.length / 2);
  const firstItem = track.children[0];
  const firstDuplicate = track.children[middleIndex];

  if (!firstItem || !firstDuplicate) return 0;

  return firstDuplicate.getBoundingClientRect().left - firstItem.getBoundingClientRect().left;
}

export function useHomeCarousel() {
  const trackRef = useRef(null);
  const resetTimeoutRef = useRef(null);

  const [carousel, setCarousel] = useState({
    page: 0,
    pages: 1,
    atStart: false,
    atEnd: false,
  });

  const updateCarousel = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const { scrollLeft, clientWidth } = track;
    const loopWidth = getLoopWidth(track);

    if (!loopWidth || !clientWidth) return;

    // Esperar a que termine el desplazamiento antes de ajustar
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
    }

    if (scrollLeft >= loopWidth - 1) {
      resetTimeoutRef.current = setTimeout(() => {
        const currentTrack = trackRef.current;
        if (!currentTrack) return;

        const currentLoopWidth = getLoopWidth(currentTrack);

        if (currentLoopWidth > 0 && currentTrack.scrollLeft >= currentLoopWidth - 1) {
          currentTrack.scrollLeft -= currentLoopWidth;
        }
      }, 120);
    }

    // Calcular la posición equivalente dentro de la primera copia
    const normalizedScroll = scrollLeft >= loopWidth ? scrollLeft % loopWidth : scrollLeft;

    const pages = Math.max(1, Math.ceil((loopWidth - 2) / clientWidth));

    const page = Math.min(pages - 1, Math.round(normalizedScroll / clientWidth));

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

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) return;

    const interval = setInterval(() => {
      track.scrollBy({
        left: track.clientWidth,
        behavior: "smooth",
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  const scrollCatalog = (direction) => {
    const track = trackRef.current;
    if (!track) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const behavior = reduceMotion ? "auto" : "smooth";
    const loopWidth = getLoopWidth(track);

    if (!loopWidth) return;

    // Si estamos al principio, pasar a la copia equivalente
    // permite desplazarse hacia atrás sin quedarse bloqueado.
    if (direction < 0 && track.scrollLeft <= 2) {
      track.scrollLeft = loopWidth;
    }

    track.scrollBy({
      left: direction * track.clientWidth,
      behavior,
    });
  };

  return {
    trackRef,
    carousel,
    updateCarousel,
    scrollCatalog,
  };
}
