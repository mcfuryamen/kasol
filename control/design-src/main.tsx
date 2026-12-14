import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./App";
import { ToastViewport } from "./toast";

const queryClient = new QueryClient({
  // Tanpa refetch otomatis saat fokus/reconnect/mount: halaman terasa
  // refresh sendiri tiap kembali ke tab. Data segar hanya lewat tombol
  // Muat ulang dan invalidasi sesudah simpan.
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
    },
  },
});

const el = document.getElementById("root");
if (el) {
  createRoot(el).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
        <ToastViewport />
      </QueryClientProvider>
    </StrictMode>,
  );
}
