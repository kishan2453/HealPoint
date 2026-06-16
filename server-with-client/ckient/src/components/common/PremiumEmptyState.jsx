import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router"; // Fixed: react-router-dom to react-router per new v7 standard in project
import "./PremiumEmptyState.css";

const PremiumEmptyState = ({ 
  icon: Icon, 
  title, 
  description, 
  actionText, 
  actionLink 
}) => {
  return (
    <motion.div 
      className="premium-empty-state"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <motion.div 
        className="empty-state-icon-wrapper"
        animate={{ y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
      >
        <div className="empty-state-icon-glow"></div>
        {Icon && <Icon className="empty-state-icon" />}
      </motion.div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-description">{description}</p>
      {actionText && actionLink && (
        <Link to={actionLink} className="btn btn-primary premium-action-btn">
          {actionText}
        </Link>
      )}
    </motion.div>
  );
};

export default PremiumEmptyState;
