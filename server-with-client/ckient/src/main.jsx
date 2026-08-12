import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App.jsx";
import { BrowserRouter } from "react-router";
import store from "./redux/store.js";
import "./index.css";
import "./PremiumDesign.css";
import "./UnifiedHealPoint.css";
import "./DesignSystem.css";
import { LanguageProvider } from "./i18n/index.jsx";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <LanguageProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </LanguageProvider>
  </Provider>
);
