import { useState } from 'react';
import { Download, RefreshCw, Share, ShieldCheck, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { usePwaController } from './pwaRuntime';
import { userPwaController } from './userPwaController';
import { api } from '@/shared/api/httpClient';
import PushPreferences from './PushPreferences';
import './DevicePreferencesCard.css';

export default function DevicePreferencesCard() {
  const lang = useLanguageStore((s) => s.lang);
  const en = lang === 'en';
  const pwa = usePwaController(userPwaController);
  const [checkNote, setCheckNote] = useState('');

  const handleCheckUpdate = async () => {
    setCheckNote('');
    const ok = await pwa.checkForUpdates();
    setCheckNote(
      ok
        ? (en ? 'Worker update check completed.' : 'បានពិនិត្យកំណែកម្មវិធីរួចរាល់។')
        : (en ? 'Update check unavailable right now.' : 'មិនអាចពិនិត្យកំណែថ្មីនៅពេលនេះទេ។')
    );
  };

  return (
    <section className="kp-device-card" aria-label={en ? 'App, Offline & Device Readiness' : 'ស្ថានភាពកម្មវិធី និងឧបករណ៍'}>
      <header className="kp-device-card__head">
        <div className="kp-device-card__title">
          <Smartphone size={16} aria-hidden="true" />
          <h2>{en ? 'App & Device Readiness' : 'ស្ថានភាពកម្មវិធី PWA និងឧបករណ៍'}</h2>
        </div>
        <span className={`kp-device-pill${pwa.isOnline ? ' is-online' : ' is-offline'}`}>
          {pwa.isOnline ? <Wifi size={12} aria-hidden="true" /> : <WifiOff size={12} aria-hidden="true" />}
          <span>{pwa.isOnline ? (en ? 'Online' : 'អនឡាញ') : (en ? 'Offline' : 'គ្មានអ៊ីនធឺណិត')}</span>
        </span>
      </header>

      <dl className="kp-device-rows">
        <div className="kp-device-row">
          <dt>{en ? 'Display mode' : 'របៀបបង្ហាញ'}</dt>
          <dd>{pwa.isStandalone ? (en ? 'Running as an app' : 'កំពុងប្រើជាកម្មវិធី') : (en ? 'Browser tab' : 'ផ្ទាំងកម្មវិធីរុករក')}</dd>
        </div>
        <div className="kp-device-row">
          <dt>{en ? 'App worker' : 'ប្រព័ន្ធក្រៅអ៊ីនធឺណិត'}</dt>
          <dd>{pwa.updateReady ? (en ? 'Update ready' : 'មានកំណែថ្មី') : pwa.swReady ? (en ? 'Active & isolated' : 'ដំណើរការ · ឯករាជ្យ') : (en ? 'Standby' : 'រង់ចាំ')}</dd>
        </div>
      </dl>

      <div className="kp-device-card__actions">
        {pwa.updateReady ? (
          <button type="button" className="kp-device-btn is-primary" onClick={pwa.applyUpdate}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>{en ? 'Reload update' : 'ផ្ទុកកំណែថ្មី'}</span>
          </button>
        ) : (
          <button type="button" className="kp-device-btn" onClick={handleCheckUpdate} disabled={!pwa.isOnline || pwa.checkingUpdate}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>{pwa.checkingUpdate ? (en ? 'Checking…' : 'កំពុងពិនិត្យ…') : (en ? 'Check updates' : 'ពិនិត្យកំណែថ្មី')}</span>
          </button>
        )}

        {!pwa.isStandalone && !pwa.installedThisSession && pwa.installPromptReady && (
          <button type="button" className="kp-device-btn is-primary" onClick={pwa.promptInstall} disabled={!pwa.isOnline || pwa.installing}>
            <Download size={14} aria-hidden="true" />
            <span>{en ? 'Install app' : 'ដំឡើងកម្មវិធី'}</span>
          </button>
        )}
      </div>

      {!pwa.isStandalone && !pwa.installedThisSession && pwa.iosEligible && (
        <p className="kp-device-note">
          <Share size={13} aria-hidden="true" />
          <span>
            {en
              ? 'On iPhone/iPad Safari: tap Share then "Add to Home Screen" for full-screen launch and notifications.'
              : 'លើ iPhone/iPad Safari៖ ចុច Share រួចជ្រើស "Add to Home Screen" ដើម្បីប្រើពេញអេក្រង់។'}
          </span>
        </p>
      )}

      {pwa.installFailed && <p className="kp-device-feedback" role="status">{en
        ? 'The install prompt closed unexpectedly. Try opening the app again from your browser.'
        : 'ផ្ទាំងដំឡើងបានបិទដោយមិនរំពឹងទុក។ សូមសាកបើកកម្មវិធីម្ដងទៀតពីកម្មវិធីរុករក។'}</p>}

      {checkNote && <p className="kp-device-feedback" role="status">{checkNote}</p>}

      <PushPreferences audience="user" lang={lang} api={api} pwa={pwa} />
      <p className="kp-device-note is-security">
        <ShieldCheck size={13} aria-hidden="true" />
        <span>{en ? 'Sensitive APIs, payments & guest proofs remain network-only.' : 'ទិន្នន័យទូទាត់ គណនី និងបញ្ជីភ្ញៀវមិនត្រូវបានរក្សាទុកក្រៅអ៊ីនធឺណិតឡើយ។'}</span>
      </p>
    </section>
  );
}
