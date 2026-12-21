/* Synced from scripts/pwa/PushPreferences.jsx. Run node scripts/sync-pwa-assets.cjs to update. */
import { useEffect, useRef, useState } from 'react';
import { appPushRegistration, clearPushDevice, pushBinding } from './pushBinding.mjs';
import './PushPreferences.css';

const categoryLabels = {
  user: [
    ['RSVP responses', 'ចម្លើយចូលរួម'],
    ['Payment updates', 'ស្ថានភាពការទូទាត់'],
    ['Invitation delivery issues', 'បញ្ហាក្នុងការផ្ញើសំបុត្រអញ្ជើញ'],
    ['Event reminders', 'ការរំលឹកអំពីកម្មវិធី'],
    ['Daily RSVP summary', 'សង្ខេបចម្លើយចូលរួមប្រចាំថ្ងៃ'],
  ],
  admin: [
    ['Payments awaiting review', 'ការទូទាត់រង់ចាំពិនិត្យ'],
    ['Invitation delivery issues', 'បញ្ហាក្នុងការផ្ញើសំបុត្រអញ្ជើញ'],
    ['Operational alerts', 'ការជូនដំណឹងប្រតិបត្តិការ'],
  ],
};

function decodeKey(key) {
  return Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
}

export default function PushPreferences({ audience, lang, api, pwa }) {
  const en = lang === 'en';
  const copy = (english, khmer) => en ? english : khmer;
  const path = audience === 'admin' ? '/v1/admin/notifications/push' : '/v1/notifications/push';
  const [state, setState] = useState(null);
  const [categories, setCategories] = useState(audience === 'admin' ? 7 : 31);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);
  const supported = Boolean(globalThis.isSecureContext && typeof Notification !== 'undefined'
    && 'PushManager' in window && 'indexedDB' in window && (!pwa.iosEligible || pwa.isStandalone));

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!supported || !pwa.swReady || !pwa.isOnline) return undefined;
    let current = true;
    const refresh = async () => {
      try {
        const local = await pushBinding(audience);
        const revoke = (id) => api.delete(path + '/' + id);
        const registration = await appPushRegistration(audience);
        const subscription = await registration?.pushManager.getSubscription();
        const response = await api.get(path, { params: local?.active ? { device: local.id } : undefined });
        const data = response.data;
        const subscribed = Boolean(local?.active && subscription && data.categories != null);
        const expired = Boolean(local?.active && !subscribed);
        const prepared = subscribed || (!local && !subscription) || await clearPushDevice(audience, revoke);
        if (!current) return;
        setState({ ...data, id: local?.id, subscribed, expired, registration: prepared ? registration : null });
        if (data.categories != null) setCategories(data.categories);
      } catch {
        if (current) setState({ failed: true });
      }
    };
    refresh();
    return () => { current = false; };
  }, [api, audience, path, pwa.isOnline, pwa.swReady, revision, supported]);

  const update = async (operation, failure) => {
    setBusy(true);
    setMessage('');
    try {
      await operation();
    } catch (error) {
      setMessage(error?.status === 429
        ? copy('Wait a minute before sending another test.', 'សូមរង់ចាំមួយនាទីសិន មុនសាកល្បងម្ដងទៀត។')
        : failure || copy('Push settings could not be updated. Try again.', 'មិនអាចកែការកំណត់ការជូនដំណឹង។ សូមព្យាយាមម្ដងទៀត។'));
    } finally {
      setBusy(false);
      setRevision((value) => value + 1);
    }
  };

  const preferences = { categories, language: en ? 'en' : 'km' };
  const revoke = (id) => api.delete(path + '/' + id);
  const enable = () => update(async () => {
    const registration = state.registration;
    // Apple requires subscribe to run directly inside the activating gesture.
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeKey(state.publicKey),
    });
    if (!mounted.current) {
      await subscription.unsubscribe();
      return;
    }
    const id = crypto.randomUUID();
    await pushBinding(audience, { id, active: false });
    const { endpoint, keys } = subscription.toJSON();
    await api.put(path + '/' + id, {
      endpoint,
      p256dh: keys.p256dh.replace(/=+$/, ''),
      auth: keys.auth.replace(/=+$/, ''),
      preferences,
    });
    const binding = await pushBinding(audience);
    if (binding?.id !== id || !mounted.current || !await registration.pushManager.getSubscription()) {
      await revoke(id);
      throw new Error('Push enrollment interrupted');
    }
    await pushBinding(audience, { id, active: true });
  });
  const sendTest = () => update(async () => {
    const response = await api.post(path + '/' + state.id + '/test');
    setMessage(response.data.outcome === 'ACCEPTED'
      ? copy('The push service accepted the test. Check this device for the notification.',
        'សេវាកម្មបានទទួលសារសាកល្បង។ សូមពិនិត្យការជូនដំណឹងលើឧបករណ៍នេះ។')
      : copy('The push service did not accept the test.', 'សេវាកម្មមិនបានទទួលសារសាកល្បងទេ។'));
  }, copy('The test could not be sent. Try again.', 'មិនអាចផ្ញើសារសាកល្បង។ សូមព្យាយាមម្ដងទៀត។'));

  let status;
  if (pwa.iosEligible && !pwa.isStandalone) status = copy('Add to Home Screen to use push notifications.', 'បន្ថែមទៅអេក្រង់ដើម ដើម្បីប្រើការជូនដំណឹង។');
  else if (!supported) status = copy('Push is unavailable in this browser.', 'កម្មវិធីរុករកនេះមិនគាំទ្រការជូនដំណឹង Push។');
  else if (Notification.permission === 'denied') status = copy('Allow notifications for this site in your browser settings, then reopen the app.', 'សូមអនុញ្ញាតការជូនដំណឹងសម្រាប់គេហទំព័រនេះក្នុងការកំណត់កម្មវិធីរុករក រួចបើកកម្មវិធីម្ដងទៀត។');
  else if (!pwa.isOnline) status = copy('Reconnect to change push settings.', 'ភ្ជាប់អ៊ីនធឺណិតឡើងវិញ ដើម្បីកែការជូនដំណឹង។');
  else if (!pwa.swReady) status = copy('Waiting for the app worker.', 'កំពុងរង់ចាំកម្មវិធី។');
  else if (!state) status = copy('Checking this device…', 'កំពុងពិនិត្យឧបករណ៍នេះ…');
  else if (state.failed) status = copy('Could not check push settings.', 'មិនអាចពិនិត្យការកំណត់ការជូនដំណឹង។');
  else if (!state.available) status = copy('Web Push is unavailable on this server.', 'ម៉ាស៊ីនមេនេះមិនទាន់គាំទ្រការជូនដំណឹង Push។');
  else if (state.subscribed) status = copy('Enabled on this device.', 'បានបើកលើឧបករណ៍នេះ។');
  else if (!state.registration) status = copy('This device could not be prepared. Try again.', 'មិនអាចរៀបចំឧបករណ៍នេះ។ សូមព្យាយាមម្ដងទៀត។');
  else if (state.expired) status = copy('Reconnect this device to receive push again.', 'ភ្ជាប់ឧបករណ៍នេះឡើងវិញ ដើម្បីទទួលការជូនដំណឹង។');
  else status = copy('Enable push to get alerts when the app is closed.', 'បើកការជូនដំណឹង ដើម្បីទទួលដំណឹងពេលបិទកម្មវិធី។');

  const actionable = supported && state?.available && state.registration && Notification.permission !== 'denied' && pwa.isOnline;
  return (
    <div className="pwa-push-preferences">
      <h3>{copy('Push notifications', 'ការជូនដំណឹង Push')}</h3>
      <p role="status">{status}</p>
      {actionable && !state.subscribed && (
        <button type="button" onClick={enable} disabled={busy}>
          {state.expired ? copy('Reconnect device', 'ភ្ជាប់ឧបករណ៍ឡើងវិញ') : copy('Enable push', 'បើកការជូនដំណឹង')}
        </button>
      )}
      {state?.subscribed && (
        <>
          <fieldset disabled={!actionable || busy}>
            <legend>{copy('Alerts on this device', 'ការជូនដំណឹងលើឧបករណ៍នេះ')}</legend>
            {categoryLabels[audience].map(([english, khmer], index) => (
              <label key={english}>
                <input type="checkbox" checked={Boolean(categories & (1 << index))}
                  onChange={() => setCategories((mask) => mask ^ (1 << index))} />
                {copy(english, khmer)}
              </label>
            ))}
          </fieldset>
          <div className="pwa-push-preferences__actions">
            <button type="button" disabled={!actionable || busy || categories === state.categories}
              onClick={() => update(() => api.patch(path + '/' + state.id, preferences))}>
              {copy('Save alerts', 'រក្សាទុកការកំណត់')}
            </button>
            <button type="button" disabled={!actionable || busy} onClick={sendTest}>{copy('Send test', 'ផ្ញើសារសាកល្បង')}</button>
            <button type="button" disabled={busy} onClick={() => update(async () => {
              if (!await clearPushDevice(audience, revoke)) {
                setMessage(copy('Push is paused here. Server removal will retry after reconnecting.',
                  'បានផ្អាកការជូនដំណឹងនៅទីនេះ។ ការដកចេញនឹងបន្តក្រោយភ្ជាប់អ៊ីនធឺណិត។'));
              }
            })}>{copy('Turn off push', 'បិទការជូនដំណឹង')}</button>
          </div>
        </>
      )}
      {supported && (state?.failed || (state?.available && !state.registration)) && (
        <button type="button" disabled={busy || !pwa.isOnline} onClick={() => setRevision((value) => value + 1)}>{copy('Retry', 'ព្យាយាមម្ដងទៀត')}</button>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
