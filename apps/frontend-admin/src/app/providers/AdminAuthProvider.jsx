/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { readAuth, writeAuth, clearAuth, clearAdminSessionCopy } from "../../shared/utils";
import { authService } from "../../shared/api";
import { clearAdminPrivateLocalData } from "../../shared/pwa/clearAdminPrivateData";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [auth, setAuth] = useState(() => readAuth());

    const refreshSession = useCallback(() => {
        setAuth(readAuth());
    }, []);

    useEffect(() => {
        const handleStorage = (event) => {
            if (event.key === "koupreng.admin.auth") {
                clearAdminSessionCopy();
                refreshSession();
            }
        };

        const handleWindowFocus = () => refreshSession();

        window.addEventListener("storage", handleStorage);
        window.addEventListener("focus", handleWindowFocus);

        return () => {
            window.removeEventListener("storage", handleStorage);
            window.removeEventListener("focus", handleWindowFocus);
        };
    }, [refreshSession]);

    useEffect(() => {
        if (!auth) clearAdminPrivateLocalData().catch(() => {});
    }, [auth]);

    const login = useCallback(async (identifier, password) => {
        const res = await authService.login(identifier, password);
        const role = res?.user?.role;
        if (role !== "ADMIN") {
            throw new Error("គណនីនេះមិនមែនជា Admin ទេ។ សូមប្រើគណនី Admin ដើម្បីចូល។");
        }
        const prevId = readAuth()?.user?.id;
        if (prevId && res?.user?.id && String(prevId) !== String(res.user.id)) {
            clearAdminPrivateLocalData().catch(() => {});
        }
        const session = {
            accessToken: res.accessToken,
            tokenType: res.tokenType || "Bearer",
            expiresAt: res.expiresAt,
            user: res.user,
        };
        writeAuth(session);
        setAuth(session);
        return session;
    }, []);

    const logout = useCallback(async () => {
        const token = readAuth()?.accessToken;
        clearAuth();
        setAuth(null);
        clearAdminPrivateLocalData().catch(() => {});
        try {
            await authService.logout(token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
        } catch {
            // ignore network/logout errors
        }
    }, []);

    const value = useMemo(
        () => ({
            user: auth?.user || null,
            accessToken: auth?.accessToken || null,
            isAuthenticated: Boolean(auth?.accessToken),
            login,
            logout,
            refreshSession,
        }),
        [auth, login, logout, refreshSession]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return ctx;
}
