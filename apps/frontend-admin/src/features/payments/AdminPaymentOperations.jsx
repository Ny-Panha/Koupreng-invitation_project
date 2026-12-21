import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import { useResource } from "../../shared/hooks";

export default function AdminPaymentOperations() {
  const { lang } = useAdminLanguage();
  const copy = (en, km) => lang === "en" ? en : km;
  const reconciliation = useResource(adminManagementService.paymentReconciliationQueue);
  const webhooks = useResource(adminManagementService.paymentWebhookDeliveries);
  const deliveries = Array.isArray(webhooks.data?.deliveries) ? webhooks.data.deliveries : [];
  return <section className="payment-operations" aria-label={copy("Payment operations", "ប្រតិបត្តិការទូទាត់")}>
    <div>
      <h2>{copy("Bank evidence requiring review", "ភស្តុតាងធនាគារដែលត្រូវពិនិត្យ")}</h2>
      <p role={reconciliation.error ? "alert" : "status"}>{reconciliation.error
        ? copy("Evidence queue is unavailable.", "មិនអាចផ្ទុកជួរភស្តុតាង។")
        : reconciliation.loading ? copy("Loading evidence queue…", "កំពុងផ្ទុកជួរភស្តុតាង…")
        : reconciliation.data?.total == null ? copy("Evidence count is unavailable.", "មិនមានចំនួនភស្តុតាង។")
        : <><strong>{reconciliation.data.total}</strong> {copy(reconciliation.data.total === 1 ? "record in the review queue" : "records in the review queue", "កំណត់ត្រាក្នុងជួរពិនិត្យ")}</>}</p>
    </div>
    <div>
      <h2>{copy("Recent webhook deliveries", "ការផ្ញើ Webhook ថ្មីៗ")}</h2>
      <p role={webhooks.error ? "alert" : "status"}>{webhooks.error
        ? copy("Delivery history is unavailable.", "មិនអាចផ្ទុកប្រវត្តិការផ្ញើ។")
        : webhooks.loading ? copy("Loading delivery history…", "កំពុងផ្ទុកប្រវត្តិការផ្ញើ…")
        : webhooks.data?.enabled ? copy("Delivery enabled", "បានបើកការផ្ញើ") : copy("Delivery disabled", "បានបិទការផ្ញើ")}</p>
      {!webhooks.loading && !webhooks.error && <dl>
        {[
          [["PENDING", "IN_FLIGHT"], copy("Queued", "កំពុងរង់ចាំ")],
          [["DELIVERED"], copy("Delivered", "បានផ្ញើ")],
          [["DEAD"], copy("Retries exhausted", "អស់ចំនួនព្យាយាម")],
        ].map(([statuses, label]) => <div key={label}><dt>{label}</dt><dd>{deliveries.filter(item => statuses.includes(item.status)).length}</dd></div>)}
      </dl>}
    </div>
  </section>;
}
