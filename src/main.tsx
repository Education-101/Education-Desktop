import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { Provider } from "react-redux";
import { store } from "./redux/store.ts";
import { LanguageProvider } from './i18n';

// Electron on Windows: after a native confirm()/alert() the text fields stop
// accepting typing until the window is refocused, so refocus after each one.
const nativeConfirm = window.confirm.bind(window);
const nativeAlert = window.alert.bind(window);
const refocus = () => void window.api?.refocus?.();
window.confirm = (message?: string) => {
  const answer = nativeConfirm(message);
  refocus();
  return answer;
};
window.alert = (message?: unknown) => {
  nativeAlert(message);
  refocus();
};

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </Provider>
  </React.StrictMode>,
);

