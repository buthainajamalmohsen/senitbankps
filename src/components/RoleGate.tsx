import { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

type AppRole = "admin" | "supervisor" | "agent";

interface RoleGateProps {
  children: ReactNode;
  allowedRoles: AppRole | AppRole[];
  fallback?: ReactNode;
}

/**
 * Component to conditionally render content based on user role
 * Usage: <RoleGate allowedRoles={["admin", "supervisor"]}><AdminPanel /></RoleGate>
 */
export function RoleGate({ children, allowedRoles, fallback = null }: RoleGateProps) {
  const { hasPermission } = useAuth();

  if (!hasPermission(allowedRoles)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
