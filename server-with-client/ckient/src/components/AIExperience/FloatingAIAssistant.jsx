import React, { useState } from "react";
import { FaAtom, FaBrain, FaCalendarCheck, FaChartLine, FaTimes } from "react-icons/fa";
import { Link } from "react-router";
import { motion, AnimatePresence } from "framer-motion";

const FloatingAIAssistant = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className={`floating-ai ${open ? "open" : ""}`} style={{ zIndex: 9999 }}>
      <AnimatePresence>
        {open && (
          <motion.div 
            className="floating-ai-panel"
            initial={{ opacity: 0, y: 50, scale: 0.9, rotateX: 10 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, y: 20, scale: 0.95, transition: { duration: 0.2 } }}
            transition={{ type: "spring", damping: 20, stiffness: 200 }}
            style={{ transformOrigin: "bottom right" }}
          >
            <div className="floating-ai-head">
              <div>
                <span>CareVision</span>
                <strong>Innovation hub</strong>
              </div>
              <motion.button 
                type="button" 
                onClick={() => setOpen(false)} 
                aria-label="Close innovation hub"
                whileHover={{ rotate: 90, scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <FaTimes />
              </motion.button>
            </div>
            <div className="floating-ai-chat">
              <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="bot">
                Future Healthcare Lab is online with live care pathways and analytics.
              </motion.p>
              <motion.p initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="user">
                CareOS signal strength: 98%
              </motion.p>
              <motion.p initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="bot typing">
                Synchronizing booking, capacity, and patient readiness signals...
              </motion.p>
            </div>
            <motion.div 
              className="ai-suggestions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              <Link to="/doctors">
                <motion.div whileHover={{ x: 5, backgroundColor: "rgba(15, 118, 110, 0.05)" }} style={{ padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FaCalendarCheck /> Book smart appointment
                </motion.div>
              </Link>
              <Link to="/innovation-center">
                <motion.div whileHover={{ x: 5, backgroundColor: "rgba(15, 118, 110, 0.05)" }} style={{ padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FaBrain /> Open innovation center
                </motion.div>
              </Link>
              <Link to="/analytics-lab">
                <motion.div whileHover={{ x: 5, backgroundColor: "rgba(15, 118, 110, 0.05)" }} style={{ padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FaChartLine /> View analytics lab
                </motion.div>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button 
        className="floating-ai-button" 
        type="button" 
        onClick={() => setOpen((value) => !value)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        animate={{ 
          boxShadow: open ? "0 0 20px rgba(15, 118, 110, 0.5)" : "0 4px 15px rgba(0,0,0,0.1)"
        }}
      >
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.4 }}
        >
          {open ? <FaTimes /> : <FaAtom />}
        </motion.div>
        {!open && <span>Lab</span>}
      </motion.button>
    </div>
  );
};

export default FloatingAIAssistant;
