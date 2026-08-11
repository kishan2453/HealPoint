import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./AdminFinal.css";
import "./PremiumDesign.css";
import "./UnifiedHealPoint.css";
import "./PremiumAuth.css";
import "./PremiumWorkspace.css";
import "./DesignSystem.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import store from "./redux/store.js";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </Provider>,
);
