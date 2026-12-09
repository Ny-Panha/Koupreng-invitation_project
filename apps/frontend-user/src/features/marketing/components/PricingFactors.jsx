import { LayoutTemplate, Sparkles } from "lucide-react";
import { BentoCard } from "@/shared/ui/vendor/kokonutui/BentoCard";

// Public plan discovery, with no amounts or package entitlements implied.
export default function PricingFactors({ copy, compact = false }) {
  const factors = [
    {
      icon: LayoutTemplate,
      badge: copy("ជំហានទី ១", "Step 1"),
      title: copy("ជ្រើសរើសគំរូធៀបអញ្ជើញ", "Your invitation design"),
      description: copy(
        "គំរូធៀបកំណត់រចនាបទ និងបរិយាកាសនៃថ្ងៃមង្គលរបស់អ្នក។ អ្នកអាចមើលជាមុនបានគ្រប់គំរូ ចំណែកគំរូប្រណីតនីមួយៗមានបង្ហាញតម្លៃ និងលក្ខខណ្ឌប្រើប្រាស់ច្បាស់លាស់។",
        "A design sets the look of your invitation. Preview it first. Individual premium designs have their own price and access checks when you choose."
      ),
    },
    {
      icon: Sparkles,
      badge: copy("ជំហានទី ២", "Step 2"),
      title: copy("ជ្រើសរើសកញ្ចប់សេវាកម្ម", "Your service package"),
      description: copy(
        "កញ្ចប់សេវាកម្មកំណត់ចំនួនធៀប ចំនួនភ្ញៀវ សុពលភាពប្រើប្រាស់ និងឧបករណ៍គ្រប់គ្រងដូចជាការរៀបតុ និងស្កេន QR។ សូមចូលគណនីដើម្បីមើលព័ត៌មានលម្អិតបច្ចុប្បន្ន។",
        "A package sets invitation and guest limits, duration and included tools. Sign in to compare the current details, including any premium design access."
      ),
    },
  ];

  return (
    <div className={`kp-price-factors${compact ? " kp-price-factors--compact" : ""}`}>
      {factors.map((f) => (
        <BentoCard
          key={f.title}
          icon={f.icon}
          badge={f.badge}
          title={f.title}
          description={f.description}
        />
      ))}
    </div>
  );
}
