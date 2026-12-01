import { Toaster } from "sonner";
import { AuthProvider } from "./context/AuthContext";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Toaster
        theme="dark"
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{ style: { background: "#fffaf1", border: "1px solid rgba(30,26,23,.16)", color: "#1e1a17", fontFamily: "Poppins, sans-serif" } }}
      />
    </AuthProvider>
  );
}
