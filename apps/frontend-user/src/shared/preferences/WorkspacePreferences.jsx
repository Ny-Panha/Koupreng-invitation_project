import { Link } from 'react-router-dom';
import FormField from '@/shared/ui/FormField';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { useAppearanceStore } from '@/stores/useAppearanceStore';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { useWorkspacePreferences } from './useWorkspacePreferences';

export default function WorkspacePreferences() {
  const t = useUiCopy();
  const { mode, setMode } = useAppearanceStore();
  const { lang, setLang } = useLanguageStore();
  const { preferences, setPreference } = useWorkspacePreferences();
  const device = t('តាមឧបករណ៍', 'Use device setting');
  const fields = [
    [t('ផ្ទៃបង្ហាញ', 'Appearance'), mode, setMode, [['light', t('ភ្លឺ', 'Light')], ['dark', t('ងងឹត', 'Dark')], ['system', device]]],
    [t('ភាសា', 'Language'), lang, setLang, [['km', 'ខ្មែរ'], ['en', 'English']]],
    [t('ចលនា', 'Motion'), preferences.motion, value => setPreference('motion', value), [['system', device], ['reduce', t('កាត់បន្ថយចលនា', 'Reduce motion')]]],
    [t('គម្លាត', 'Spacing'), preferences.density, value => setPreference('density', value), [['comfortable', t('ទូលាយ', 'Comfortable')], ['compact', t('បង្រួម', 'Compact')]]],
    [t('ទំហំអក្សរ', 'Text size'), preferences.text, value => setPreference('text', value), [['default', t('ធម្មតា', 'Default')], ['large', t('ធំ', 'Large')]]],
  ];
  return <section id="preferences" className="workspace-preferences" aria-labelledby="workspace-preferences-title">
    <h2 id="workspace-preferences-title">{t('ការកំណត់ការបង្ហាញ', 'Display and accessibility')}</h2>
    <div className="workspace-preferences-grid">
      {fields.map(([label, value, onChange, options]) => <FormField key={label} label={label}>
        <select value={value} onChange={event => onChange(event.target.value)}>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </FormField>)}
    </div>
    <Link className="workspace-button" to="/app/notifications?view=settings">{t('ការកំណត់ការជូនដំណឹង', 'Notification preferences')}</Link>
  </section>;
}
