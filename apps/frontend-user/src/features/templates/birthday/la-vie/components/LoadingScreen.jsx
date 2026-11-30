export default function LoadingScreen({ copy }) {
  return <div className="lv-loading" role="status"><span>La Vie</span>{copy("កំពុងផ្ទុកធៀប…", "Preparing your invitation…")}</div>;
}
