import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";

// --- NOVO: Lógica de Captura de Referência ---
const urlParams = new URLSearchParams(window.location.search);
const refId = urlParams.get('ref');
if (refId) {
  // Salva o ID do referrer no localStorage
  localStorage.setItem("referrer_id", refId);
  console.log(`Referral ID captured: ${refId}`);
}
// --- FIM da Lógica de Captura de Referência ---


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