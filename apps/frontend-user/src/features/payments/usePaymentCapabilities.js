import { useEffect, useState } from "react";
import { paymentService } from "./paymentService";

export function usePaymentCapabilities() {
  const [capabilities, setCapabilities] = useState(null);

  useEffect(() => {
    if (typeof paymentService.capabilities !== "function") return;
    let active = true;
    paymentService.capabilities()
      .then((response) => { if (active) setCapabilities(response); })
      .catch(() => { /* The existing product checkout remains available. */ });
    return () => { active = false; };
  }, []);

  return capabilities;
}
