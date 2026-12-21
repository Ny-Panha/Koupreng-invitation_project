import { useLocation } from 'react-router-dom';
import { Download, RefreshCw, Share, Wifi, WifiOff, X } from 'lucide-react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { isAuthScreen } from '@/features/auth/model/authScreenPaths';
import { isPwaSurface, useNotificationBadge, usePwaController, useVisualViewportKeyboard } from './pwaRuntime';
import { api } from '@/shared/api/httpClient';
import { userPwaController } from './userPwaController';
import './PwaStatusHost.css';

export default function PwaStatusHost() {
  const { pathname, search } = useLocation();
  const lang = useLanguageStore((s) => s.lang);
  const { isAuthenticated, user } = useAuth();
  const en = lang === 'en';
  const enabled = isPwaSurface(pathname, search);
  const pwa = usePwaController(userPwaController, enabled);
  useVisualViewportKeyboard();

  const isStudio = /^\/app\/events\/\d+\/invitation(?:\/|$)/.test(pathname);
  const offlineMessage = isAuthScreen(pathname)
    ? (en ? 'Reconnect to sign in.' : 'ភ្ជាប់អ៊ីនធឺណិតឡើងវិញ ដើម្បីចូលប្រើកម្មវិធី។')
    : isStudio
      ? (en ? 'Keep this editor open. Reconnect to save or publish.' : 'សូមទុកផ្ទាំងកែសម្រួលនេះឱ្យនៅបើក។ ភ្ជាប់អ៊ីនធឺណិតឡើងវិញ ដើម្បីរក្សាទុក ឬផ្សព្វផ្សាយ។')
      : (en ? 'Saves, payments, tickets & check-in require an internet connection.' : 'ការរក្សាទុក ការទូទាត់ សំបុត្រ QR និងការស្កេនត្រូវការអ៊ីនធឺណិត។');
  useNotificationBadge({ audience: 'user', accountId: enabled && isAuthenticated ? user?.id : null, api });
  const canSuggestInstall =
    isAuthenticated && /^\/app(?:\/|$)/.test(pathname) &&
    pwa.isOnline && !pwa.updateReady && !pwa.connectionRestored &&
    !pwa.isStandalone &&
    !pwa.installedThisSession &&
    !pwa.dismissed &&
    (pwa.installPromptReady || pwa.iosEligible || pwa.installFailed);

  if (!enabled || (pwa.isOnline && !pwa.updateReady && !canSuggestInstall && !pwa.connectionRestored)) {
    return null;
  }

  return (
    <div className="kp-pwa-stack" role="region" aria-label={en ? 'App connection and updates' : 'ស្ថានភាពកម្មវិធី'}>
      {!pwa.isOnline && (
        <div className="kp-pwa-pill kp-pwa-pill--offline">
          <WifiOff size={15} aria-hidden="true" />
          <div className="kp-pwa-copy" role="status">
            <strong>{pwa.connectionChecked ? (en ? 'Still offline' : 'នៅតែគ្មានអ៊ីនធឺណិត') : (en ? 'Offline mode' : 'គ្មានអ៊ីនធឺណិត')}</strong>
            <span>
              {offlineMessage}
            </span>
          </div>
          <button
            type="button"
            className="kp-pwa-btn"
            onClick={pwa.recheckConnection}
            aria-label={en ? 'Check connection' : 'ពិនិត្យការតភ្ជាប់'}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>{en ? 'Check' : 'ពិនិត្យ'}</span>
          </button>
        </div>
      )}

      {pwa.connectionRestored && (
        <div className="kp-pwa-pill kp-pwa-pill--online" role="status">
          <Wifi size={15} aria-hidden="true" />
          <strong>{en ? 'Connection restored' : 'បានភ្ជាប់អ៊ីនធឺណិតឡើងវិញ'}</strong>
        </div>
      )}

      {pwa.isOnline && !pwa.connectionRestored && pwa.updateReady && (
        <div className="kp-pwa-pill kp-pwa-pill--update">
          <RefreshCw size={15} aria-hidden="true" />
          <div className="kp-pwa-copy" role="status">
            <strong>{en ? 'Update available' : 'មានកំណែថ្មីរួចរាល់'}</strong>
            <span>
              {pwa.closeOtherTabs
                ? (en ? 'Save your work, then close all Koupreng tabs and reopen the app.' : 'រក្សាទុកការងារ បិទផ្ទាំងគូព្រេងទាំងអស់ រួចបើកកម្មវិធីម្ដងទៀត។')
                : isStudio
                ? (en ? 'Save your edits before reloading.' : 'សូមរក្សាទុកការកែប្រែមុនពេលផ្ទុកឡើងវិញ។')
                : (en ? 'Reload to activate the latest version.' : 'ផ្ទុកឡើងវិញដើម្បីប្រើកំណែថ្មីបំផុត។')}
            </span>
          </div>
          <div className="kp-pwa-actions">
            <button type="button" className="kp-pwa-btn kp-pwa-btn--primary" onClick={pwa.applyUpdate}>
              {en ? 'Reload' : 'ផ្ទុកឡើងវិញ'}
            </button>
            <button
              type="button"
              className="kp-pwa-close"
              onClick={pwa.dismissUpdate}
              aria-label={en ? 'Dismiss update notice' : 'បិទដំណឹងកំណែថ្មី'}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {canSuggestInstall && (
        <div className="kp-pwa-pill kp-pwa-pill--install" role="region" aria-label={en ? 'Install Koupreng' : 'ដំឡើងកម្មវិធីគូព្រេង'}>
          <Download size={15} aria-hidden="true" />
          <div className="kp-pwa-copy">
            <strong>{en ? 'Install Koupreng' : 'ដំឡើងកម្មវិធីគូព្រេង'}</strong>
            <span role={pwa.installFailed ? 'status' : undefined}>
              {pwa.installFailed
                ? (en ? 'Installation did not finish. Open App & Device Readiness to try again.' : 'ការដំឡើងមិនទាន់បានជោគជ័យ។ សូមចូលផ្នែកស្ថានភាពកម្មវិធី និងឧបករណ៍ ដើម្បីសាកម្ដងទៀត។')
                : pwa.installPromptReady
                ? (en ? 'Open your event workspace from the home screen.' : 'បើកកន្លែងគ្រប់គ្រងកម្មវិធីពីអេក្រង់ដើម។')
                : (en ? 'Safari: tap Share, then "Add to Home Screen".' : 'Safari៖ ចុចប៊ូតុង Share រួចជ្រើស "Add to Home Screen"។')}
            </span>
          </div>
          <div className="kp-pwa-actions">
            {pwa.installPromptReady ? (
              <button
                type="button"
                className="kp-pwa-btn kp-pwa-btn--primary"
                disabled={pwa.installing}
                onClick={pwa.promptInstall}
              >
                {en ? (pwa.installing ? 'Installing…' : 'Install') : (pwa.installing ? 'កំពុងដំឡើង…' : 'ដំឡើង')}
              </button>
            ) : pwa.iosEligible && !pwa.installFailed && (
              <span className="kp-pwa-ios-badge" aria-hidden="true"><Share size={13} /></span>
            )}
            <button
              type="button"
              className="kp-pwa-close"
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
