import React from "react";
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const data = JSON.parse(localStorage.getItem("doctorApp") || "null");
  const token = data?.token;
  if (!token) return <Navigate to="/login" replace />;
  return children;
}
