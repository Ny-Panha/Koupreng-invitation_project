import { useState } from 'react';
import { Eye, EyeOff, Globe, KeyRound, Lock } from 'lucide-react';
import Modal from '@/shared/ui/Modal';

const VISIBILITY_OPTIONS = [
  {
    value: 'PUBLIC',
    Icon: Globe,
    en: 'Public link',
    km: 'សាធារណៈ (បើកតាមតំណ)',
    descEn: 'Anyone with the invitation URL or QR code can open and RSVP.',
    descKm: 'ភ្ញៀវណាក៏អាចបើកមើល និងឆ្លើយតប RSVP តាមតំណភ្ជាប់ ឬ QR បាន។',
  },
  {
    value: 'PRIVATE',
    Icon: Lock,
    en: 'Private (personal guest links only)',
    km: 'ឯកជន (សម្រាប់តែតំណភ្ញៀវផ្ទាល់ខ្លួន)',
    descEn: 'Only guests with personalized invite tokens or the owner can view.',
    descKm: 'មានតែភ្ញៀវដែលមានតំណភ្ជាប់ផ្ទាល់ខ្លួន និងម្ចាស់កម្មវិធីប៉ុណ្ណោះអាចបើកមើលបាន។',
  },
  {
    value: 'PASSWORD_PROTECTED',
    Icon: KeyRound,
    en: 'Password protected',
    km: 'ការពារដោយពាក្យសម្ងាត់',
    descEn: 'Guests must enter this shared password or use their personal guest link.',
    descKm: 'ភ្ញៀវត្រូវបញ្ចូលពាក្យសម្ងាត់ ឬប្រើតំណភ្ជាប់ផ្ទាល់ខ្លួនដើម្បីចូលមើល។',
  },
];

export default function PublishReview({
  open,
  onClose,
  onConfirm,
  onCheck,
  english,
  publishing,
  error,
  visibility = 'PUBLIC',
  onVisibilityChange,
  accessPassword = '',
  onPasswordChange,
  hasSavedPassword = false,
  previewUrl = '',
  published,
  demoWarnings = [],
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const currentVisibility = visibility || 'PUBLIC';
  const passwordMissing = currentVisibility === 'PASSWORD_PROTECTED' && !hasSavedPassword && !String(accessPassword || '').trim();
  const passwordError = attempted && passwordMissing;
  const confirm = () => {
    if (passwordMissing) {
      setAttempted(true);
      document.getElementById('publish-review-password')?.focus();
      return;
    }
    onConfirm?.();
  };

  return (
    <Modal
      isOpen={open}
      onClose={publishing ? undefined : () => { setAttempted(false); setShowPassword(false); onClose?.(); }}
      className="workspace-dialog"
      size="md"
      title={published ? (english ? 'Guest access' : 'សិទ្ធិមើលរបស់ភ្ញៀវ') : (english ? 'Review publication' : 'ពិនិត្យការផ្សព្វផ្សាយ')}
      closeOnEscape={!publishing}
      closeOnBackdropClick={!publishing}
    >
      <div className="studio-publish-review-body">
        <fieldset className="studio-access-fieldset" disabled={publishing}>
          <legend>{english ? 'Guest access & privacy' : 'ការកំណត់សិទ្ធិមើលរបស់ភ្ញៀវ'}</legend>
          <div className="studio-access-options" role="radiogroup" aria-label={english ? 'Invitation visibility' : 'ភាពមើលឃើញនៃសំបុត្រអញ្ជើញ'}>
            {VISIBILITY_OPTIONS.map((opt) => {
              const Icon = opt.Icon;
              const selected = currentVisibility === opt.value;
              return (
                <label key={opt.value} className={`studio-access-option${selected ? ' is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="publish-review-visibility"
                    value={opt.value}
                    checked={selected}
                    onChange={() => onVisibilityChange?.(opt.value)}
                  />
                  <span className="studio-access-option-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span className="studio-access-option-copy">
                    <strong>{english ? opt.en : opt.km}</strong>
                    <small>{english ? opt.descEn : opt.descKm}</small>
                  </span>
                </label>
              );
            })}
          </div>

          {currentVisibility === 'PASSWORD_PROTECTED' && (
            <div className="studio-access-password-box">
              <label htmlFor="publish-review-password">
                {english ? 'Invitation access password' : 'ពាក្យសម្ងាត់ចូលមើលសំបុត្រអញ្ជើញ'}
              </label>
              <div className="studio-access-password-input-wrap">
                <input
                  id="publish-review-password"
                  type={showPassword ? 'text' : 'password'}
                  value={accessPassword}
                  onChange={(e) => onPasswordChange?.(e.target.value)}
                  autoComplete="new-password"
                  placeholder={hasSavedPassword
                    ? (english ? 'Leave blank to keep saved password, or enter new…' : 'ទុកទទេដើម្បីរក្សាពាក្យសម្ងាត់ចាស់ ឬវាយថ្មី…')
                    : undefined}
                  required={!hasSavedPassword}
                  aria-invalid={passwordError || undefined}
                  aria-describedby={passwordError ? 'publish-review-password-error' : undefined}
                />
                <button
                  type="button"
                  className="studio-password-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? (english ? 'Hide password' : 'លាក់ពាក្យសម្ងាត់') : (english ? 'Show password' : 'បង្ហាញពាក្យសម្ងាត់')}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
              {hasSavedPassword && !accessPassword?.trim() && (
                <small className="studio-access-saved-hint">
                  {english ? 'A password is already configured on the server.' : 'មានពាក្យសម្ងាត់ត្រូវបានកំណត់រួចលើម៉ាស៊ីនមេ។'}
                </small>
              )}
              {passwordError && (
                <p id="publish-review-password-error" className="studio-access-inline-alert" role="alert">
                  {english ? 'Enter an access password.' : 'សូមបញ្ចូលពាក្យសម្ងាត់។'}
                </p>
              )}
            </div>
          )}
        </fieldset>

        {previewUrl && currentVisibility !== 'PRIVATE' && (
          <div className="studio-access-url-preview">
            <span>{english ? 'Public address preview' : 'តំណភ្ជាប់សាធារណៈ'}</span>
            <code>{previewUrl}</code>
          </div>
        )}

        {demoWarnings.length > 0 && (
          <div className="studio-demo-checklist" role="region" aria-label={english ? 'Sample content check' : 'បញ្ជីត្រួតពិនិត្យទិន្នន័យគំរូ'}>
            <strong>
              {english
                ? 'Sample / demo content still detected:'
                : 'សូមពិនិត្យទិន្នន័យគំរូដែលមិនទាន់ជំនួស៖'}
            </strong>
            <ul>
              {demoWarnings.map((item) => (
                <li key={item.key}>{english ? item.labelEn : item.labelKm}</li>
              ))}
            </ul>
          </div>
        )}

        {!published && <p className="studio-publish-note">{english
          ? 'Publishing saves your draft and makes it available with these access settings.'
          : 'ការផ្សព្វផ្សាយរក្សាទុកពង្រាង និងអនុញ្ញាតឱ្យភ្ញៀវមើលតាមការកំណត់នេះ។'}</p>}

        {error && <p className="studio-access-inline-alert" role="alert">{error}</p>}
        {error && onCheck && (
          <button type="button" className="workspace-button" disabled={publishing} onClick={onCheck}>
            {english ? 'Check publication status' : 'ពិនិត្យស្ថានភាពផ្សព្វផ្សាយ'}
          </button>
        )}

        <div className="studio-publish-actions">
          <button type="button" disabled={publishing} onClick={() => { setAttempted(false); setShowPassword(false); onClose?.(); }}>
            {english ? 'Keep editing' : 'បន្តកែសម្រួល'}
          </button>
          <button type="button" className="workspace-button primary" disabled={publishing} onClick={confirm}>
            {published
              ? (english ? (publishing ? 'Saving…' : 'Save access settings') : (publishing ? 'កំពុងរក្សាទុក…' : 'រក្សាទុកការកំណត់សិទ្ធិ'))
              : (english ? (publishing ? 'Publishing…' : 'Confirm publication') : (publishing ? 'កំពុងផ្សព្វផ្សាយ…' : 'បញ្ជាក់ការផ្សព្វផ្សាយ'))}
          </button>
        </div>
      </div>
    </Modal>
  );
}
