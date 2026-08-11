import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router"; // Fixed: react-router-dom to react-router per new v7 standard in project
import "./PremiumEmptyState.css";

const PremiumEmptyState = ({ 
  icon: Icon, 
  title, 
  description, 
  actionText, 
  actionLink,
  actions = [],
}) => {
  const renderedActions = actions.map((action, index) => {
    const className = `${action.className || "btn btn-primary premium-action-btn"} empty-state-action-btn`;
    return action.link ? (
      <Link key={index} to={action.link} className={className}>
        {action.icon || null} {action.text}
      </Link>
    ) : (
      <button key={index} type="button" className={className} onClick={action.onClick}>
        {action.icon || null} {action.text}
      </button>
    );
  });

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
      {(actions.length ? renderedActions : (actionText && actionLink ? (
        <Link to={actionLink} className="btn btn-primary premium-action-btn">
          {actionText}
        </Link>
      ) : null))}
    </motion.div>
  );
};

export default PremiumEmptyState;
