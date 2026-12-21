import { Download, RefreshCw, Share, Wifi, WifiOff, X } from 'lucide-react';
import { useAdminLanguage } from '../../app/providers/AdminLanguageProvider';
import { useNotificationBadge, usePwaController, useVisualViewportKeyboard } from './pwaRuntime';
import { useAuth } from '../../app/providers/AdminAuthProvider';
import { api } from '../api/adminHttpClient';
import { adminPwaController } from './adminPwaController';
import './AdminPwaStatusHost.css';

export default function AdminPwaStatusHost({ login = false }) {
  if (import.meta.env.MODE === 'telegram') return null;
  return <AdminPwaStatus login={login} />;
}

function AdminPwaStatus({ login }) {
  const { lang } = useAdminLanguage();
  const en = lang === 'en';
  const pwa = usePwaController(adminPwaController);
  const { user } = useAuth();
  useVisualViewportKeyboard();
  useNotificationBadge({ audience: 'admin', accountId: user?.id, api });

  const canSuggestInstall =
    !login && Boolean(user) &&
    pwa.isOnline && !pwa.updateReady && !pwa.connectionRestored &&
    !pwa.isStandalone &&
    !pwa.installedThisSession &&
    !pwa.dismissed &&
    (pwa.installPromptReady || pwa.iosEligible || pwa.installFailed);

  if (pwa.isOnline && !pwa.updateReady && !canSuggestInstall && !pwa.connectionRestored) {
    return null;
  }

  return (
    <div className={`ka-pwa-stack${login ? ' ka-pwa-stack--login' : ''}`} role="region" aria-label={en ? 'Admin connection and updates' : 'ស្ថានភាពប្រព័ន្ធរដ្ឋបាល'}>
      {!pwa.isOnline && (
        <div className="ka-pwa-pill ka-pwa-pill--offline">
          <WifiOff size={15} aria-hidden="true" />
          <div className="ka-pwa-copy" role="status">
            <strong>{pwa.connectionChecked ? (en ? 'Still offline' : 'នៅតែគ្មានអ៊ីនធឺណិត') : (en ? 'Admin offline' : 'ប្រព័ន្ធគ្មានអ៊ីនធឺណិត')}</strong>
            <span>
              {login
                ? (en ? 'Reconnect to sign in.' : 'ភ្ជាប់អ៊ីនធឺណិតឡើងវិញដើម្បីចូលគណនី។')
                : en
                ? 'Approvals, KHQR reviews, and directory actions require live connectivity.'
                : 'ការអនុម័ត និងការផ្ទៀងផ្ទាត់ KHQR ត្រូវការអ៊ីនធឺណិតផ្ទាល់។'}
            </span>
          </div>
          <button type="button" className="ka-pwa-btn" onClick={pwa.recheckConnection} aria-label={en ? 'Check connection' : 'ពិនិត្យការតភ្ជាប់'}>
            <RefreshCw size={13} aria-hidden="true" />
            <span>{en ? 'Check' : 'ពិនិត្យ'}</span>
          </button>
        </div>
      )}

      {pwa.connectionRestored && (
        <div className="ka-pwa-pill ka-pwa-pill--online" role="status">
          <Wifi size={15} aria-hidden="true" />
          <strong>{en ? 'Connection restored' : 'បានភ្ជាប់អ៊ីនធឺណិតឡើងវិញ'}</strong>
        </div>
      )}

      {pwa.isOnline && !pwa.connectionRestored && pwa.updateReady && (
        <div className="ka-pwa-pill ka-pwa-pill--update">
          <RefreshCw size={15} aria-hidden="true" />
          <div className="ka-pwa-copy" role="status">
            <strong>{en ? 'SILK OS update ready' : 'មានកំណែ SILK OS ថ្មីរួចរាល់'}</strong>
            <span>{pwa.closeOtherTabs
              ? (en ? 'Save your work, then close all Admin tabs and reopen SILK OS.' : 'រក្សាទុកការងារ បិទផ្ទាំងរដ្ឋបាលទាំងអស់ រួចបើក SILK OS ម្ដងទៀត។')
              : (en ? 'Reload when ready to switch safely.' : 'ផ្ទុកឡើងវិញដើម្បីប្រើកំណែថ្មី។')}</span>
          </div>
          <div className="ka-pwa-actions">
            <button type="button" className="ka-pwa-btn ka-pwa-btn--primary" onClick={pwa.applyUpdate}>
              {en ? 'Reload' : 'ផ្ទុកឡើងវិញ'}
            </button>
            <button
              type="button"
              className="ka-pwa-close"
              onClick={pwa.dismissUpdate}
              aria-label={en ? 'Dismiss update' : 'បិទដំណឹងកំណែថ្មី'}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {canSuggestInstall && (
        <div className="ka-pwa-pill ka-pwa-pill--install" role="region" aria-label={en ? 'Install SILK OS' : 'ដំឡើងកម្មវិធី SILK OS'}>
          <Download size={15} aria-hidden="true" />
          <div className="ka-pwa-copy">
            <strong>{en ? 'Install Koupreng Admin' : 'ដំឡើង Koupreng Admin'}</strong>
            <span role={pwa.installFailed ? 'status' : undefined}>
              {pwa.installFailed
                ? (en ? 'Installation did not finish. Open Device Readiness to try again.' : 'ការដំឡើងមិនទាន់បានជោគជ័យ។ សូមចូលផ្នែកស្ថានភាពឧបករណ៍ ដើម្បីសាកម្ដងទៀត។')
                : pwa.installPromptReady
                ? (en ? 'Dedicated SILK OS window for approvals & monitoring.' : 'បើកប្រើផ្ទាំងរដ្ឋបាលរហ័សពីអេក្រង់ដើម។')
                : (en ? 'Safari: tap Share, then "Add to Home Screen".' : 'Safari៖ ចុច Share រួចជ្រើស "Add to Home Screen"។')}
            </span>
          </div>
          <div className="ka-pwa-actions">
            {pwa.installPromptReady ? (
              <button
                type="button"
                className="ka-pwa-btn ka-pwa-btn--primary"
                disabled={pwa.installing}
                onClick={pwa.promptInstall}
              >
                {en ? (pwa.installing ? 'Installing…' : 'Install') : (pwa.installing ? 'កំពុងដំឡើង…' : 'ដំឡើង')}
              </button>
            ) : pwa.iosEligible && !pwa.installFailed && (
              <span className="ka-pwa-ios-badge" aria-hidden="true"><Share size={13} /></span>
            )}
            <button
              type="button"
              className="ka-pwa-close"
              onClick={pwa.dismissInstall}
              aria-label={en ? 'Dismiss install suggestion' : 'បិទការណែនាំដំឡើង'}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
