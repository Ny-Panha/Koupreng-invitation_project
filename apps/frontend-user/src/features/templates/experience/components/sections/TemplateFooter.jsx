import MandatoryClosingSection from "../../../shared/v10/MandatoryClosingSection";
import { ceremonyVariant } from "../../../shared/v10/ceremonyTheme";

/**
 * TemplateFooter — delegates to the transparent, colorful MandatoryClosingSection
 * so every template shares the Koupreng logo, social links, and display typography.
 */
export default function TemplateFooter({ content = {} }) {
    const english = String(content.languageMode).toLowerCase() === "en";
    const variant = ceremonyVariant(content.variant || content.code);
    return (
        <MandatoryClosingSection
            content={content}
            english={english}
            variant={variant}
            showCouple
            showApology={Boolean(content.apologyText || content.apologyTextEn)}
            showBrandLogo={content.showBrandMark !== false}
        />
    );
}
