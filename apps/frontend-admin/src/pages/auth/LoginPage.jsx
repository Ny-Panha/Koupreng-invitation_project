import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AdminAuthProvider";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  LockKeyhole,
  Mail,
  KeyRound,
} from "lucide-react";
import BrandLogo from "../../shared/branding/BrandLogo";
import { authService } from "../../shared/api";
import { USER_APP_URL } from "../../shared/config/runtime";
import AdminLoginScene from './AdminLoginScene';
import "./LoginPage.css";

function safeNext(searchParams) {
  const next = searchParams.get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  return next;
}

function isStrongPassword(value) {
  return typeof value === "string" && value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

export default function LoginPage() {
  const [mode, setMode] = useState("login"); // "login" | "forgot" | "reset"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [resetEmail, setResetEmail] = useState("");
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const language = useAdminLanguage();
  const lang = language?.lang || "km";
  const isKm = lang === "km";
  const isExpired = searchParams.get("expired") === "true";
  const isUnauthorized = searchParams.get("error") === "unauthorized";

  const switchMode = (nextMode) => {
    setError("");
    setNotice("");
    if (nextMode === "forgot") {
      setForgotSubmitted(false);
      if (!resetEmail && identifier.includes("@")) {
        setResetEmail(identifier.trim());
      }
    }
    if (nextMode === "login") {
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
    }
    setMode(nextMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      navigate(safeNext(searchParams), { replace: true });
    } catch (err) {
      setError(
        err?.message ||
        (isKm
          ? "ការចូលប្រើប្រាស់បានបរាជ័យ សូមពិនិត្យព័ត៌មានម្តងទៀត"
          : "Sign-in failed. Please verify your credentials and try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (loading || forgotSubmitted) return;
    setError("");
    setNotice("");

    const trimmedEmail = resetEmail.trim();
    if (!trimmedEmail) {
      setError(isKm ? "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលរបស់អ្នក" : "Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword(trimmedEmail);
      setForgotSubmitted(true);
      setNotice(
        isKm
          ? "ប្រសិនបើអ៊ីមែលនេះមានក្នុងប្រព័ន្ធ សូមពិនិត្យប្រអប់សំបុត្រ ឬ Spam ដើម្បីទទួល Reset Token។"
          : "If this email exists in the system, check your inbox or spam folder for the reset token."
      );
    } catch (err) {
      setError(
        err?.message ||
          (isKm
            ? "មិនអាចផ្ញើសំណើកំណត់លេខសម្ងាត់បានទេ។ សូមព្យាយាមម្តងទៀត។"
            : "Could not request password reset. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setNotice("");

    const trimmedToken = resetToken.trim();
    if (!trimmedToken || trimmedToken.length > 255) {
      setError(isKm ? "សូមបញ្ចូល Reset Token ពីអ៊ីមែលរបស់អ្នក" : "Please enter the reset token from your email.");
      return;
    }
    if (!isStrongPassword(newPassword)) {
      setError(
        isKm
          ? "លេខសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៨ តួអក្សរ និងមានទាំងអក្សរ និងលេខ។"
          : "New password must be at least 8 characters and include both letters and numbers."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(isKm ? "លេខសម្ងាត់ទាំងពីរមិនត្រូវគ្នាទេ។" : "Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(trimmedToken, newPassword);
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setMode("login");
      setNotice(
        isKm
          ? "បានកំណត់លេខសម្ងាត់ថ្មីដោយជោគជ័យ។ សូមចូលគណនីដោយប្រើលេខសម្ងាត់ថ្មី។"
          : "Password reset successfully. Please sign in with your new password."
      );
    } catch (err) {
      setError(
        err?.message ||
          (isKm
            ? "មិនអាចកំណត់លេខសម្ងាត់បានទេ។ សូមពិនិត្យ Reset Token ម្តងទៀត។"
            : "Could not reset password. Please verify the reset token.")
      );
    } finally {
      setLoading(false);
    }
  };

  const headerTitle =
    mode === "forgot"
      ? isKm ? "ភ្លេចលេខសម្ងាត់?" : "Forgot password?"
      : mode === "reset"
        ? isKm ? "កំណត់លេខសម្ងាត់ថ្មី" : "Set new password"
        : isKm ? "សូមស្វាគមន៍មកវិញ" : "Welcome Back";

  const headerSubtitle =
    mode === "forgot"
      ? isKm
        ? "បញ្ចូលអ៊ីមែលគណនី Admin ដើម្បីទទួល Reset Token។"
        : "Enter your admin email address to receive a reset token."
      : mode === "reset"
        ? isKm
          ? "បញ្ចូល Reset Token ពីអ៊ីមែល និងបង្កើតលេខសម្ងាត់ថ្មី។"
          : "Enter the reset token from your email and choose a new password."
        : isKm
          ? "ចូលគណនីដើម្បីគ្រប់គ្រងគូព្រេង។"
          : "Sign in to manage the Koupreng platform.";

  return (
    <main className="admin-login" lang={lang}>
      <aside className="admin-login-showcase" aria-label={isKm ? "ការណែនាំអំពីប្រព័ន្ធ" : "Console brand overview"}>
        <svg className="admin-login-lattice" viewBox="0 0 400 400" fill="none" aria-hidden="true">
          <defs>
            <pattern id="silk-lattice" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24 0L48 24L24 48L0 24Z" stroke="currentColor" strokeWidth="0.7" />
              <circle cx="24" cy="24" r="3" stroke="currentColor" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="400" height="400" fill="url(#silk-lattice)" />
        </svg>

        <div className="admin-login-showcase-inner">
          <a
            href={USER_APP_URL}
            className="admin-login-showcase-mark"
            aria-label={isKm ? "គូព្រេង · ទំព័រដើម" : "Koupreng · Home"}
          >
            <BrandLogo variant="auth" priority decorative />
          </a>
          <AdminLoginScene isKm={isKm} />
        </div>
      </aside>

      <section className="admin-login-workspace" aria-labelledby="admin-login-title">
        <div className="admin-login-topbar">
          <a href={USER_APP_URL} className="admin-login-mobile-brand" aria-label={isKm ? "Koupreng · ទំព័រដើម" : "Koupreng · Home"}>
            <BrandLogo variant="icon" priority decorative />
            <span>Koupreng</span>
          </a>

          <div className="admin-login-language" role="group" aria-label={isKm ? "ជ្រើសរើសភាសា" : "Language selection"}>
            <button type="button" onClick={() => language?.setLang("km")} aria-pressed={isKm} lang="km">
              ខ្មែរ
            </button>
            <button type="button" onClick={() => language?.setLang("en")} aria-pressed={!isKm} lang="en">
              EN
            </button>
          </div>
        </div>

        <div className="admin-login-panel">
          <header className="admin-login-header">
            <p className="admin-login-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              {isKm ? "ផ្ទាំងគ្រប់គ្រង" : "Admin portal"}
            </p>
            <h1 id="admin-login-title">{headerTitle}</h1>
            <p className="admin-login-subtitle">{headerSubtitle}</p>
          </header>

          {mode === "login" && isExpired && !error && !notice && (
            <div role="status" className="admin-login-notice admin-login-notice--warning">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{isKm
                ? "សម័យការរបស់អ្នកបានផុតកំណត់។ សូមចូលគណនីម្តងទៀត។"
                : "Your session has expired. Please sign in again."}</span>
            </div>
          )}

          {mode === "login" && isUnauthorized && !error && !notice && (
            <div role="status" className="admin-login-notice admin-login-notice--error">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{isKm
                ? "អ្នកមិនមានសិទ្ធិចូលទំព័រនេះទេ។ សូមប្រើគណនីអ្នកគ្រប់គ្រង (Admin)។"
                : "You do not have permission to view that resource. Please sign in as an Admin."}</span>
            </div>
          )}

          {notice && (
            <div role="status" className="admin-login-notice admin-login-notice--success">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div id="admin-login-error" role="alert" className="admin-login-notice admin-login-notice--error">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleSubmit} className="admin-login-form" aria-busy={loading}>
              <div className="admin-login-field">
                <label htmlFor="identifier">{isKm ? "អ៊ីមែល ឬ លេខទូរស័ព្ទ" : "Email or Phone"}</label>
                <input
                  id="identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={isKm ? "បញ្ចូលអ៊ីមែល ឬ លេខទូរស័ព្ទ" : "Enter your email or phone"}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  disabled={loading}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "admin-login-error" : undefined}
                />
              </div>

              <div className="admin-login-field">
                <div className="admin-login-field-header">
                  <label htmlFor="password">{isKm ? "ពាក្យសម្ងាត់" : "Password"}</label>
                  <button
                    type="button"
                    className="admin-login-link"
                    onClick={() => switchMode("forgot")}
                    disabled={loading}
                  >
                    {isKm ? "ភ្លេចលេខសម្ងាត់?" : "Forgot password?"}
                  </button>
                </div>
                <div className="admin-login-password">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isKm ? "បញ្ចូលពាក្យសម្ងាត់" : "Enter your password"}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "admin-login-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="admin-login-eye"
                    aria-pressed={showPassword}
                    aria-label={showPassword
                      ? isKm ? "លាក់ពាក្យសម្ងាត់" : "Hide password"
                      : isKm ? "បង្ហាញពាក្យសម្ងាត់" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="admin-login-submit">
                {loading ? <Loader2 size={18} className="admin-login-spinner" aria-hidden="true" /> : null}
                <span>{loading
                  ? isKm ? "កំពុងផ្ទៀងផ្ទាត់..." : "Authenticating..."
                  : isKm ? "ចូលគណនី" : "Sign In"}</span>
                {!loading && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>
          )}

          {mode === "forgot" && (
            <div className="admin-login-form">
              {!forgotSubmitted ? (
                <form onSubmit={handleForgotSubmit} className="admin-login-form" aria-busy={loading}>
                  <div className="admin-login-field">
                    <label htmlFor="reset-email">{isKm ? "អាសយដ្ឋានអ៊ីមែល" : "Email address"}</label>
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder={isKm ? "ឧ. admin@koupreng.com" : "e.g. admin@koupreng.com"}
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      disabled={loading}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "admin-login-error" : undefined}
                    />
                  </div>

                  <button type="submit" disabled={loading} className="admin-login-submit">
                    {loading ? <Loader2 size={18} className="admin-login-spinner" aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
                    <span>{loading
                      ? isKm ? "កំពុងផ្ញើ..." : "Sending..."
                      : isKm ? "ផ្ញើសំណើកំណត់លេខសម្ងាត់" : "Send reset instructions"}</span>
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  className="admin-login-submit"
                  onClick={() => switchMode("reset")}
                >
                  <KeyRound size={18} aria-hidden="true" />
                  <span>{isKm ? "បញ្ចូល Reset Token ដើម្បីប្តូរលេខសម្ងាត់" : "Enter reset token to set new password"}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}

              <div className="admin-login-secondary-actions">
                <button
                  type="button"
                  className="admin-login-back-btn"
                  onClick={() => switchMode("login")}
                  disabled={loading}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>{isKm ? "ត្រឡប់ទៅការចូលគណនី" : "Back to sign in"}</span>
                </button>
                {!forgotSubmitted && (
                  <button
                    type="button"
                    className="admin-login-link"
                    onClick={() => switchMode("reset")}
                    disabled={loading}
                  >
                    {isKm ? "មាន Reset Token រួចហើយ?" : "Already have a token?"}
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === "reset" && (
            <form onSubmit={handleResetSubmit} className="admin-login-form" aria-busy={loading}>
              <div className="admin-login-field">
                <label htmlFor="reset-token">{isKm ? "លេខកូដសម្ងាត់ (Reset Token)" : "Reset token"}</label>
                <input
                  id="reset-token"
                  type="password"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder={isKm ? "បិទភ្ជាប់ Reset Token ពីអ៊ីមែល" : "Paste reset token from email"}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={255}
                  required
                  disabled={loading}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "admin-login-error" : undefined}
                />
              </div>

              <div className="admin-login-field">
                <label htmlFor="new-password">{isKm ? "លេខសម្ងាត់ថ្មី" : "New password"}</label>
                <div className="admin-login-password">
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={isKm ? "យ៉ាងតិច ៨ តួអក្សរ (អក្សរ និងលេខ)" : "At least 8 characters (letters & numbers)"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={100}
                    required
                    disabled={loading}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "admin-login-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="admin-login-eye"
                    aria-pressed={showNewPassword}
                    aria-label={showNewPassword
                      ? isKm ? "លាក់លេខសម្ងាត់" : "Hide password"
                      : isKm ? "បង្ហាញលេខសម្ងាត់" : "Show password"}
                  >
                    {showNewPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="admin-login-field">
                <label htmlFor="confirm-password">{isKm ? "បញ្ជាក់លេខសម្ងាត់ថ្មី" : "Confirm new password"}</label>
                <div className="admin-login-password">
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={isKm ? "បញ្ចូលលេខសម្ងាត់ម្តងទៀត" : "Repeat new password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={100}
                    required
                    disabled={loading}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "admin-login-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="admin-login-eye"
                    aria-pressed={showConfirmPassword}
                    aria-label={showConfirmPassword
                      ? isKm ? "លាក់លេខសម្ងាត់" : "Hide password"
                      : isKm ? "បង្ហាញលេខសម្ងាត់" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="admin-login-submit">
                {loading ? <Loader2 size={18} className="admin-login-spinner" aria-hidden="true" /> : <KeyRound size={18} aria-hidden="true" />}
                <span>{loading
                  ? isKm ? "កំពុងរក្សាទុក..." : "Saving..."
                  : isKm ? "កំណត់លេខសម្ងាត់ថ្មី" : "Reset password"}</span>
              </button>

              <div className="admin-login-secondary-actions">
                <button
                  type="button"
                  className="admin-login-back-btn"
                  onClick={() => switchMode("login")}
                  disabled={loading}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>{isKm ? "ត្រឡប់ទៅការចូលគណនី" : "Back to sign in"}</span>
                </button>
                <button
                  type="button"
                  className="admin-login-link"
                  onClick={() => switchMode("forgot")}
                  disabled={loading}
                >
                  {isKm ? "ផ្ញើ Token ម្តងទៀត" : "Request token again"}
                </button>
              </div>
            </form>
          )}

          <p className="admin-login-access-note">
            <LockKeyhole size={14} aria-hidden="true" />
            <span>{isKm ? "សម្រាប់តែអ្នកគ្រប់គ្រងដែលមានសិទ្ធិ" : "For authorized administrators only"}</span>
          </p>
        </div>

        <footer className="admin-login-footer">
          {isKm ? "© 2026 គូព្រេង។ រក្សាសិទ្ធិគ្រប់យ៉ាង។" : "© 2026 Koupreng. All rights reserved."}
        </footer>
      </section>
    </main>
  );
}
