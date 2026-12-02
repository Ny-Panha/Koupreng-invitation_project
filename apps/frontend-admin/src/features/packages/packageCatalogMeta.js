import {
  Armchair,
  BarChart3,
  Bot,
  CheckCircle2,
  Crown,
  QrCode,
  Users,
} from "lucide-react";

export const EMPTY_FORM = {
  packageName: "",
  code: "",
  description: "",
  price: "0.00",
  currency: "USD",
  billingInterval: "YEARLY",
  durationDays: "365",
  maxInvitations: "1",
  maxGuests: "40",
  maxGuestsPerInvitation: "40",
  maxTeamMembers: "1",
  featuresJson: "{}",
  premiumTemplatesEnabled: false,
  qrInvitationsEnabled: true,
  qrCheckInEnabled: false,
  seatingEnabled: false,
  advancedAnalyticsEnabled: false,
  customBrandingEnabled: false,
  teamMembersEnabled: false,
  aiAssistantEnabled: false,
  active: true,
  publicVisible: false,
  sortOrder: "0",
};

export const RESOLVER_PLANS = {
  BASIC: { price: "0.01", currency: "USD" },
  PRO: { price: "199.00", currency: "USD" },
  PREMIUM: { price: "499.00", currency: "USD" },
};

export function getPlanCheckoutStatus(plan) {
  const code = plan?.code?.toUpperCase();
  const resolverPlan = RESOLVER_PLANS[code];
  const isSellable = Boolean(resolverPlan);
  const isDev = Boolean(code?.startsWith("DEV_"));
  const priceMismatch =
    isSellable &&
    (Number(plan?.price || 0).toFixed(2) !== Number(resolverPlan.price).toFixed(2) ||
      plan?.currency !== resolverPlan.currency);
  return { isSellable, isDev, resolverPlan, priceMismatch };
}

export const FEATURE_LIST = [
  {
    key: "premiumTemplatesEnabled",
    label: "គំរូ Premium",
    labelKm: "គំរូ Premium",
    labelEn: "Premium Templates",
    sublabel: "បើកសិទ្ធិប្រើប្រាស់ម៉ូតសំបុត្រអញ្ជើញលំដាប់ប្រណិត",
    sublabelKm: "បើកសិទ្ធិប្រើប្រាស់ម៉ូតសំបុត្រអញ្ជើញលំដាប់ប្រណិត",
    sublabelEn: "Access to luxury and premium wedding templates",
    icon: Crown,
  },
  {
    key: "qrInvitationsEnabled",
    label: "សំបុត្រអញ្ជើញ QR",
    labelKm: "សំបុត្រអញ្ជើញ QR",
    labelEn: "QR Invitations",
    sublabel: "ចែករំលែកសំបុត្រអញ្ជើញតាម QR Code និងតំណភ្ជាប់",
    sublabelKm: "ចែករំលែកសំបុត្រអញ្ជើញតាម QR Code និងតំណភ្ជាប់",
    sublabelEn: "Share invitations via QR Code and direct links",
    icon: QrCode,
  },
  {
    key: "qrCheckInEnabled",
    label: "ស្កេន QR ពិនិត្យវត្តមាន",
    labelKm: "ស្កេន QR ពិនិត្យវត្តមាន",
    labelEn: "QR Guest Check-in",
    sublabel: "ប្រព័ន្ធស្កេនពិនិត្យវត្តមានភ្ញៀវនៅមុខរោងការ",
    sublabelKm: "ប្រព័ន្ធស្កេនពិនិត្យវត្តមានភ្ញៀវនៅមុខរោងការ",
    sublabelEn: "Scan guest QR codes at reception entrance",
    icon: CheckCircle2,
  },
  {
    key: "seatingEnabled",
    label: "រៀបចំតុភ្ញៀវ",
    labelKm: "រៀបចំតុភ្ញៀវ",
    labelEn: "Seating Chart",
    sublabel: "រៀបចំលេខតុ និងប្លង់អង្គុយសម្រាប់ភ្ញៀវកិត្តិយស",
    sublabelKm: "រៀបចំលេខតុ និងប្លង់អង្គុយសម្រាប់ភ្ញៀវកិត្តិយស",
    sublabelEn: "Table numbers and seating arrangement for guests",
    icon: Armchair,
  },
  {
    key: "advancedAnalyticsEnabled",
    label: "របាយការណ៍លម្អិត",
    labelKm: "របាយការណ៍លម្អិត",
    labelEn: "Advanced Analytics",
    sublabel: "ស្ថិតិការបើកមើលសំបុត្រអញ្ជើញ និងចំនួនភ្ញៀវ RSVP ជាក់ស្តែង",
    sublabelKm: "ស្ថិតិការបើកមើលសំបុត្រអញ្ជើញ និងចំនួនភ្ញៀវ RSVP ជាក់ស្តែង",
    sublabelEn: "Track invitation views and real-time RSVP rates",
    icon: BarChart3,
  },
  {
    key: "teamMembersEnabled",
    label: "សមាជិកក្រុមសហការ",
    labelKm: "សមាជិកក្រុមសហការ",
    labelEn: "Team Collaboration",
    sublabel: "អាច Invite សមាជិកគ្រួសារជួយរៀបចំសំបុត្រអញ្ជើញរួមគ្នា",
    sublabelKm: "អាច Invite សមាជិកគ្រួសារជួយរៀបចំសំបុត្រអញ្ជើញរួមគ្នា",
    sublabelEn: "Invite family members to co-manage invitations",
    icon: Users,
  },
  {
    key: "aiAssistantEnabled",
    label: "ជំនួយការ AI",
    labelKm: "ជំនួយការ AI",
    labelEn: "AI Assistant",
    sublabel: "ជំនួយការឆ្លាតវៃជួយសរសេរពាក្យជូនពរ និងរៀបកាលវិភាគ",
    sublabelKm: "ជំនួយការឆ្លាតវៃជួយសរសេរពាក្យជូនពរ និងរៀបកាលវិភាគ",
    sublabelEn: "Smart AI to help write blessings and event schedules",
    icon: Bot,
  },
];

export const INTERVALS = [
  { value: "YEARLY", labelKm: "ប្រចាំឆ្នាំ", labelEn: "Yearly", sub: "Yearly", days: "365" },
  { value: "MONTHLY", labelKm: "ប្រចាំខែ", labelEn: "Monthly", sub: "Monthly", days: "30" },
  { value: "ONE_TIME", labelKm: "ម្តងគត់", labelEn: "One-time", sub: "One-time", days: "90" },
  { value: "LIFETIME", labelKm: "មួយជីវិត", labelEn: "Lifetime", sub: "Lifetime", days: "9999" },
];

export const PACKAGE_PRESETS = [
  {
    label: "Free",
    name: "Free",
    code: "FREE",
    price: "0.00",
    currency: "USD",
    billingInterval: "YEARLY",
    durationDays: "365",
    maxInvitations: "1",
    maxGuests: "40",
    maxGuestsPerInvitation: "40",
    maxTeamMembers: "1",
    description: "Starter plan for small wedding invitations.",
    features: {
      qrInvitationsEnabled: true,
      premiumTemplatesEnabled: false,
      qrCheckInEnabled: false,
      seatingEnabled: false,
      advancedAnalyticsEnabled: false,
      teamMembersEnabled: false,
      aiAssistantEnabled: false,
    },
  },
  {
    label: "Standard",
    name: "Standard",
    code: "STANDARD",
    price: "49.00",
    currency: "USD",
    billingInterval: "YEARLY",
    durationDays: "365",
    maxInvitations: "5",
    maxGuests: "300",
    maxGuestsPerInvitation: "60",
    maxTeamMembers: "2",
    description: "Perfect for normal wedding events with guest check-in.",
    features: {
      qrInvitationsEnabled: true,
      premiumTemplatesEnabled: true,
      qrCheckInEnabled: true,
      seatingEnabled: false,
      advancedAnalyticsEnabled: false,
      teamMembersEnabled: true,
      aiAssistantEnabled: false,
    },
  },
  {
    label: "Pro",
    name: "Pro",
    code: "PRO",
    price: "169.00",
    currency: "USD",
    billingInterval: "YEARLY",
    durationDays: "365",
    maxInvitations: "20",
    maxGuests: "2000",
    maxGuestsPerInvitation: "100",
    maxTeamMembers: "5",
    description: "Full-featured wedding suite with seating chart, analytics, and AI.",
    features: {
      qrInvitationsEnabled: true,
      premiumTemplatesEnabled: true,
      qrCheckInEnabled: true,
      seatingEnabled: true,
      advancedAnalyticsEnabled: true,
      teamMembersEnabled: true,
      aiAssistantEnabled: true,
    },
  },
  {
    label: "Enterprise",
    name: "Enterprise",
    code: "ENTERPRISE",
    price: "399.00",
    currency: "USD",
    billingInterval: "YEARLY",
    durationDays: "365",
    maxInvitations: "100",
    maxGuests: "10000",
    maxGuestsPerInvitation: "500",
    maxTeamMembers: "20",
    description: "Unlimited invitations and large-scale wedding planner operations.",
    features: {
      qrInvitationsEnabled: true,
      premiumTemplatesEnabled: true,
      qrCheckInEnabled: true,
      seatingEnabled: true,
      advancedAnalyticsEnabled: true,
      teamMembersEnabled: true,
      aiAssistantEnabled: true,
    },
  },
  {
    label: "VIP Lifetime",
    name: "VIP Lifetime",
    code: "VIP_LIFETIME",
    price: "499.00",
    currency: "USD",
    billingInterval: "LIFETIME",
    durationDays: "9999",
    maxInvitations: "999",
    maxGuests: "99999",
    maxGuestsPerInvitation: "1000",
    maxTeamMembers: "50",
    description: "Lifetime all-access pass with maximum quotas and VIP priority support.",
    features: {
      qrInvitationsEnabled: true,
      premiumTemplatesEnabled: true,
      qrCheckInEnabled: true,
      seatingEnabled: true,
      advancedAnalyticsEnabled: true,
      teamMembersEnabled: true,
      aiAssistantEnabled: true,
    },
  },
];

export function numberOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toForm(plan) {
  return {
    ...EMPTY_FORM,
    ...plan,
    price: plan?.price ?? "0.00",
    durationDays: plan?.durationDays ?? "",
    maxInvitations: plan?.maxInvitations ?? "",
    maxGuests: plan?.maxGuests ?? "",
    maxGuestsPerInvitation: plan?.maxGuestsPerInvitation ?? "",
    maxTeamMembers: plan?.maxTeamMembers ?? "",
    sortOrder: plan?.sortOrder ?? "0",
    publicVisible: Boolean(plan?.publicVisible),
    featuresJson: plan?.featuresJson || "{}",
  };
}

export function toPayload(form) {
  return {
    ...form,
    price: numberOrNull(form.price),
    durationDays: numberOrNull(form.durationDays),
    maxInvitations: numberOrNull(form.maxInvitations),
    maxGuests: numberOrNull(form.maxGuests),
    maxGuestsPerInvitation: numberOrNull(form.maxGuestsPerInvitation),
    maxTeamMembers: numberOrNull(form.maxTeamMembers),
    sortOrder: numberOrNull(form.sortOrder) || 0,
    publicVisible: Boolean(form.publicVisible),
  };
}
