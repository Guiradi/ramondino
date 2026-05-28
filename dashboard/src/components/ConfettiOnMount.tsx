"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";

export function ConfettiOnMount() {
  useEffect(() => {
    const fire = () => {
      confetti({
        particleCount: 80,
        spread: 75,
        origin: { y: 0.25 },
        colors: ["#009C3B", "#FFDF00", "#002776", "#FFFFFF"],
      });
      confetti({
        particleCount: 60,
        spread: 90,
        startVelocity: 35,
        origin: { y: 0.45 },
        colors: ["#009C3B", "#FFDF00", "#002776"],
      });
    };
    const t = setTimeout(fire, 400);
    return () => clearTimeout(t);
  }, []);
  return null;
}
