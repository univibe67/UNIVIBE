import { Redirect, type Href } from "expo-router";
import { useAuthStore } from "../store/useAuthStore";

export default function Index() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.role);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href={(role === "Admin" ? "/(admin)" : "/(tabs)") as Href} />;
}
