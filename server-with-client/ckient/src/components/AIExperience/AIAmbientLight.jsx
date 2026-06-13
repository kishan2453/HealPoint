import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

const AIAmbientLight = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({
        x: e.clientX,
        y: e.clientY
      });
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseLeave = () => setIsVisible(false);

    window.addEventListener("mousemove", handleMouseMove);
    document.body.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.body.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [isVisible]);

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 0, // Put it behind text but over the base background
        overflow: "hidden"
      }}
    >
      <motion.div
        animate={{
          x: mousePosition.x - 400,
          y: mousePosition.y - 400,
          opacity: isVisible ? 0.8 : 0,
        }}
        transition={{
          type: "spring",
          stiffness: 40,
          damping: 30,
          mass: 0.8,
        }}
        style={{
          width: "800px",
          height: "800px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(15, 118, 110, 0.08) 0%, rgba(20, 184, 166, 0.03) 40%, rgba(255,255,255,0) 70%)",
          position: "absolute",
          filter: "blur(60px)",
        }}
      />
    </div>
  );
};

export default AIAmbientLight;
