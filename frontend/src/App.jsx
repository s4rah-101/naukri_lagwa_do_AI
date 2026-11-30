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
        toastOptions={{ style: { background: "#161e31", border: "1px solid rgba(205,165,87,.3)", color: "#f7f2e9", fontFamily: "Poppins, sans-serif" } }}
      />
    </AuthProvider>
  );
}
