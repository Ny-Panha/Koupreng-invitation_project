import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, RefreshCw, Share, WifiOff, X } from 'lucide-react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useNotificationBadge, usePwaController, useVisualViewportKeyboard } from './pwaRuntime';
import { api } from '@/shared/api/httpClient';
import { userPwaController } from './userPwaController';
import './PwaStatusHost.css';

export default function PwaStatusHost() {
  const { pathname, search } = useLocation();
  const lang = useLanguageStore((s) => s.lang);
  const { isAuthenticated, user } = useAuth();
  const en = lang === 'en';
  const pwa = usePwaController(userPwaController);
  useVisualViewportKeyboard();

  const isGuestSurface = useMemo(
    () =>
      pathname.startsWith('/i/') ||
      pathname.startsWith('/w/') ||
      pathname.startsWith('/welcome/') ||
      pathname.startsWith('/photographer/') ||
      pathname.startsWith('/telegram') ||
      pathname === '/templates/creative-canvas/preview' ||
      new URLSearchParams(search).has('embed'),
    [pathname, search]
  );

  const isStudio = /^\/app\/events\/\d+\/invitation(?:\/|$)/.test(pathname);
  useNotificationBadge({ audience: 'user', accountId: !isGuestSurface && isAuthenticated ? user?.id : null, api });
  const canSuggestInstall =
    !isGuestSurface &&
    !pwa.isStandalone &&
    !pwa.dismissed &&
    (pwa.installPromptReady || (pwa.iosEligible && isAuthenticated && pathname.startsWith('/app')));

  if (pwa.isOnline && !pwa.updateReady && !canSuggestInstall) {
    return null;
  }

  return (
    <div className="kp-pwa-stack" role="region" aria-label={en ? 'App connection and updates' : 'ស្ថានភាពកម្មវិធី'}>
      {!pwa.isOnline && (
        <div className="kp-pwa-pill kp-pwa-pill--offline" role="status" aria-live="polite">
          <WifiOff size={15} aria-hidden="true" />
          <div className="kp-pwa-copy">
            <strong>{en ? 'Offline mode' : 'គ្មានអ៊ីនធឺណិត'}</strong>
            <span>
              {en
                ? 'Saves, payments, tickets & check-in require an internet connection.'
                : 'ការរក្សាទុក ការទូទាត់ សំបុត្រ QR និងការស្កេនត្រូវការអ៊ីនធឺណិត។'}
            </span>
          </div>
          <button
            type="button"
            className="kp-pwa-btn"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>{en ? 'Retry' : 'ព្យាយាមម្ដងទៀត'}</span>
          </button>
        </div>
      )}

      {pwa.updateReady && (
        <div className="kp-pwa-pill kp-pwa-pill--update" role="status" aria-live="polite">
          <RefreshCw size={15} aria-hidden="true" />
          <div className="kp-pwa-copy">
            <strong>{en ? 'Update available' : 'មានកំណែថ្មីរួចរាល់'}</strong>
            <span>
              {pwa.closeOtherTabs
                ? (en ? 'Save your work, then close all Koupreng tabs and reopen the app.' : 'រក្សាទុកការងារ បិទផ្ទាំងគូព្រេងទាំងអស់ រួចបើកកម្មវិធីម្ដងទៀត។')
                : isStudio
                ? (en ? 'Save your edits if the editor cannot reload.' : 'សូមរក្សាទុកការកែប្រែ បើមិនអាចផ្ទុកឡើងវិញបាន។')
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
            <strong>{en ? 'Install Koupreng App' : 'ដំឡើងកម្មវិធី គូព្រេង'}</strong>
            <span>
              {pwa.installPromptReady
                ? (en ? 'Quick home-screen access for your events & guest desk.' : 'បើកប្រើរហ័សពីអេក្រង់ដើមសម្រាប់កម្មវិធីរបស់អ្នក។')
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
            ) : (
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
