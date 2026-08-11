import React from "react";
import { motion, useScroll, useSpring } from "framer-motion";

const AIScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <motion.div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "4px",
        background: "linear-gradient(90deg, #2563eb, #3b82f6, #2563eb)",
        transformOrigin: "0%",
        scaleX,
        zIndex: 10000,
        boxShadow: "0 2px 10px rgba(37, 99, 235, 0.5)"
      }}
    />
  );
};

export default AIScrollProgress;
