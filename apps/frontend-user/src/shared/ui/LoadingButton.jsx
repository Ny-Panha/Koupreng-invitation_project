import "./LoadingButton.css";

export default function LoadingButton({
  children,
  isLoading = false,
  disabled = false,
  type = "button",
  variant,
  className = "",
  onClick,
  ...props
}) {
  const variantClass = variant ? `k-loading-btn--${variant}` : "";
  return (
    <button
      type={type}
      className={`k-loading-btn ${variantClass} ${isLoading ? "k-btn-loading" : ""} ${className}`.trim()}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      onClick={onClick}
      {...props}
    >
      {isLoading ? (
        <>
          <span className="k-spinner" aria-hidden="true" />
          <span className="k-loading-btn-content">{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
