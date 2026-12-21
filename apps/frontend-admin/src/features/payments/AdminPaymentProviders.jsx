import { Landmark, RefreshCw } from "lucide-react";
import { useResource } from "../../shared/hooks";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";

export default function AdminPaymentProviders() {
  const { lang } = useAdminLanguage();
  const copy = (en, km) => lang === "en" ? en : km;
  const { data, loading, refreshing, error, reload } = useResource(adminManagementService.paymentProviderHealth);
  const names = {
    ABA_WEB_CHECKOUT: copy("ABA hosted checkout", "ការទូទាត់នៅ ABA"),
    ABA_PAYWAY_STATIC_TELEGRAM: copy("ABA static links", "តំណទូទាត់ថេរ ABA"),
    ABA_PAYWAY_OFFICIAL: copy("ABA PayWay API", "ABA PayWay API"),
    MOCK: copy("Mock checkout", "ការទូទាត់សាកល្បង"),
  };
  const enabledLabel = (enabled) => enabled === true ? copy("Enabled", "បានបើក")
    : enabled === false ? copy("Off", "បានបិទ") : copy("Unknown", "មិនទាន់ដឹង");
  const linkLabel = (configured) => configured === true ? copy("Configured", "បានកំណត់")
    : configured === false ? copy("Unconfigured", "មិនទាន់កំណត់") : copy("Unavailable", "មិនមាន");
  return <section className="payment-providers" aria-labelledby="payment-providers-title" aria-busy={loading || refreshing}>
    <header>
      <div>
        <h2 id="payment-providers-title"><Landmark size={18} aria-hidden="true" />{copy("KoupReng Pay providers", "អ្នកផ្ដល់សេវា KoupReng Pay")}</h2>
        <p>{copy("Configured checkout methods and verification capabilities.", "វិធីទូទាត់ និងមុខងារផ្ទៀងផ្ទាត់ដែលបានកំណត់។")}</p>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={reload} disabled={loading || refreshing}>
        <RefreshCw size={14} aria-hidden="true" />{copy("Refresh providers", "ផ្ទុកអ្នកផ្ដល់សេវាឡើងវិញ")}
      </button>
    </header>
    {loading && <p role="status">{copy("Loading provider configuration…", "កំពុងផ្ទុកការកំណត់អ្នកផ្ដល់សេវា…")}</p>}
    {error && <p role="alert">{copy("Could not refresh provider configuration.", "មិនអាចផ្ទុកការកំណត់អ្នកផ្ដល់សេវាបានទេ។")}</p>}
    {Array.isArray(data) && data.length > 0 && <ul>
      {data.map((provider) => <li key={provider.provider}>
        <h3>{names[provider.provider] || provider.provider}<span className={`badge ${provider.enabled ? "badge-green" : "badge-gray"}`}>{enabledLabel(provider.enabled)}</span></h3>
        <dl>
          {provider.provider === "ABA_WEB_CHECKOUT" && <>
            <div><dt>{copy("Hosted link", "តំណទូទាត់")}</dt><dd>{linkLabel(provider.checkoutUrlConfigured)}</dd></div>
            {provider.merchantName && <div><dt>{copy("Merchant", "អ្នកទទួល")}</dt><dd>{provider.merchantName}</dd></div>}
          </>}
          <div><dt>{copy("Dynamic KHQR", "KHQR បង្កើតតាមការបញ្ជាទិញ")}</dt><dd>{enabledLabel(provider.dynamicQr)}</dd></div>
          <div><dt>{copy("Bank status checks", "ពិនិត្យស្ថានភាពធនាគារ")}</dt><dd>{enabledLabel(provider.statusVerification)}</dd></div>
          <div><dt>{copy("Automatic settlement", "បញ្ជាក់ទូទាត់ស្វ័យប្រវត្តិ")}</dt><dd>{enabledLabel(provider.automaticSettlement)}</dd></div>
        </dl>
      </li>)}
    </ul>}
    {!loading && !error && (!Array.isArray(data) || data.length === 0) && <p role="status">{copy("No provider information is available.", "មិនទាន់មានព័ត៌មានអ្នកផ្ដល់សេវា។")}</p>}
  </section>;
}
