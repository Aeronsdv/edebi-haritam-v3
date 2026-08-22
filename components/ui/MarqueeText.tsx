"use client";

import React, { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";

interface MarqueeTextProps {
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span" | "div";
  speed?: number; // pixels per second
  pauseDelay?: number; // seconds to pause at start & end
  gradientFade?: boolean;
}

export function MarqueeText({
  children,
  className = "",
  as: Component = "span",
  speed = 28,
  pauseDelay = 1.8,
  gradientFade = true,
}: MarqueeTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [overflowDistance, setOverflowDistance] = useState<number>(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && measureRef.current) {
        const containerWidth = containerRef.current.clientWidth;
        const contentWidth = measureRef.current.getBoundingClientRect().width;
        const diff = contentWidth - containerWidth;
        setOverflowDistance(diff > 4 ? diff + 12 : 0);
      }
    };

    checkOverflow();

    const resizeObserver = new ResizeObserver(checkOverflow);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    if (measureRef.current) {
      resizeObserver.observe(measureRef.current);
    }

    return () => resizeObserver.disconnect();
  }, [children]);

  const isOverflowing = overflowDistance > 0;
  const duration = Math.max(2.5, overflowDistance / speed);
  const totalTime = duration * 2 + pauseDelay * 2;

  const t1 = totalTime > 0 ? pauseDelay / totalTime : 0.2;
  const t2 = totalTime > 0 ? (pauseDelay + duration) / totalTime : 0.5;
  const t3 = totalTime > 0 ? (pauseDelay * 2 + duration) / totalTime : 0.7;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsHovered(true)}
      onTouchEnd={() => setIsHovered(false)}
      className={`overflow-hidden relative w-full max-w-full min-w-0 block select-none ${
        isOverflowing && gradientFade ? "mask-marquee" : ""
      }`}
    >
      {/* Hidden invisible off-screen span purely for measuring true unconstrained text width */}
      <span
        ref={measureRef}
        aria-hidden="true"
        className={`absolute opacity-0 pointer-events-none whitespace-nowrap ${className}`}
        style={{ top: -9999, left: -9999, visibility: "hidden" }}
      >
        {children}
      </span>

      {isOverflowing ? (
        <motion.div
          className="whitespace-nowrap inline-block will-change-transform"
          animate={
            isHovered
              ? {}
              : {
                  x: [0, 0, -overflowDistance, -overflowDistance, 0],
                }
          }
          transition={{
            duration: totalTime,
            repeat: Infinity,
            repeatType: "loop",
            ease: "easeInOut",
            times: [0, t1, t2, t3, 1],
          }}
        >
          <Component className={`whitespace-nowrap inline-block ${className}`}>
            {children}
          </Component>
        </motion.div>
      ) : (
        <Component className={`block truncate w-full max-w-full ${className}`}>
          {children}
        </Component>
      )}
    </div>
  );
}
