import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";

// Registro do Service Worker (para PWA e PushAlert)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registered: ', registration);
      })
      .catch(registrationError => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

// Forçando recarregamento do bundle após correção do RPC
createRoot(document.getElementById("root")!).render(<App />);