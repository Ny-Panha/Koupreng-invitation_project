import { ShieldAlert } from "lucide-react";
import { Fragment } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../providers/AdminAuthProvider";

export default function RequireAdmin({ children }) {
    const { isAuthenticated, user, logout } = useAuth();
    const location = useLocation();

    const normalizeRole = (r) => String(r || "").toUpperCase().replace(/^ROLE_/, "");
    const userRole = normalizeRole(user?.role);
    const userRoles = Array.isArray(user?.roles) ? user.roles.map(normalizeRole) : [];

    // Invariant: Only accounts with the ADMIN role are authorized for admin operations
    const isAdmin = userRole === "ADMIN" || userRoles.includes("ADMIN");

    if (isAuthenticated && isAdmin) {
        return <Fragment key={user?.id}>{children}</Fragment>;
    }

    if (isAuthenticated && !isAdmin) {
        return (
            <div role="alert" className="min-h-screen flex items-center justify-center p-6 bg-[var(--ka-bg)] text-[var(--ka-text)]">
                <div className="max-w-md w-full rounded-3xl border border-[var(--ka-border)] bg-[var(--ka-surface)] p-8 text-center shadow-[var(--ui-shadow-overlay)]">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ka-danger-soft)] text-[var(--ka-danger)] border border-[var(--ka-danger)]/25">
                        <ShieldAlert className="h-7 w-7" />
                    </div>
                    <h2 className="text-xl font-bold text-[var(--ka-text)] mb-1">Access Denied</h2>
                    <p className="text-sm font-moul text-[var(--ka-accent)] mb-3">សិទ្ធិត្រូវបានបដិសេធ</p>
                    <p className="text-xs text-[var(--ka-text-muted)] mb-6 leading-relaxed">
                        Your account ({user?.email || userRole || "current session"}) does not have administrator privileges.
                        Only verified accounts with the <strong className="text-[var(--ka-accent)] font-semibold">ADMIN</strong> role can access the Koupreng Admin Console.
                    </p>
                    <button
                        type="button"
                        onClick={() => logout()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--ui-theme-danger-action)] hover:opacity-90 px-5 py-2.5 text-xs font-semibold text-[var(--ui-theme-on-danger-action)] transition-opacity shadow-sm cursor-pointer"
                    >
                        Sign Out & Switch Account
                    </button>
                </div>
            </div>
        );
    }

    const nextPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(nextPath)}`} replace />;
}
