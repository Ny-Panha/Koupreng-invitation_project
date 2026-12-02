function resolveIntlLocale(lang) {
    return lang === "km" ? "km-KH" : "en-GB";
}

export function formatDate(value, lang = "en") {
    if (!value) return "—";
    try {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return "—";
        return d.toLocaleDateString(resolveIntlLocale(lang), {
            timeZone: "Asia/Phnom_Penh",
            year: "numeric",
            month: "short",
            day: "2-digit",
        });
    } catch {
        return "—";
    }
}

export function formatDateTime(value, lang = "en") {
    if (!value) return "—";
    try {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return "—";
        return d.toLocaleString(resolveIntlLocale(lang), {
            timeZone: "Asia/Phnom_Penh",
            year: "numeric",
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return "—";
    }
}

export function formatMoney(amount, currency = "USD") {
    if (amount === null || amount === undefined || amount === "") return "—";
    const num = Number(amount);
    if (Number.isNaN(num)) return "—";
    const code = String(currency || "USD").toUpperCase();
    if (code === "KHR") {
        return `KHR ${new Intl.NumberFormat("en-US", {
            maximumFractionDigits: 0,
            minimumFractionDigits: 0,
        }).format(Math.round(num))}`;
    }
    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: code,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(num);
    } catch {
        return `${num.toFixed(2)} ${code}`.trim();
    }
}

export function formatRevenue(report) {
    if (report?.revenueComparable === false) {
        const totals = report.revenueByCurrency;
        if (!totals || typeof totals !== "object" || Array.isArray(totals)) return "—";
        return Object.entries(totals)
            .map(([currency, amount]) => {
                const formatted = formatMoney(amount, currency);
                return formatted.startsWith(currency) ? formatted : `${currency} ${formatted}`;
            })
            .join(" · ") || "—";
    }
    return formatMoney(report?.totalRevenue, report?.currency || "USD");
}
