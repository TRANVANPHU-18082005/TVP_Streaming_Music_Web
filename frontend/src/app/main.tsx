import { createRoot } from "react-dom/client";
import { store } from "@/store/store";
import { injectStore } from "@/lib/axios";
import { initCapacitorApp } from "@/lib/capacitorInit";
import { router } from "@/app/routes/route";
import "@/index.css";
import { AppWithRouter } from "@/app/provider";

// Inject Redux store into Axios before rendering
injectStore(store);
// Initialize native Capacitor integrations (no-op on web)
initCapacitorApp({
  onNavigate: (to) => {
    void router.navigate(to, { replace: true });
  },
});

createRoot(document.getElementById("root")!).render(
    <AppWithRouter />
);
