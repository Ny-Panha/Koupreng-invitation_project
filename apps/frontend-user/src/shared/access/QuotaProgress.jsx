import { useLanguageStore } from '@/stores/useLanguageStore';
import { quotaNames } from './accessCopy';
import { feedback } from '../feedback/feedback';
import './access.css';

export default function QuotaProgress({ usage, resource, scope, event }) {
  const en = useLanguageStore(state => state.lang) === 'en';
  if (!usage || !Number.isFinite(Number(usage.used)) || usage.used == null) return null;
  const limited = usage.limit != null;
  const reached = limited && Number(usage.used) >= Number(usage.limit);
  const near = limited && usage.limit > 0 && usage.used / usage.limit >= .9;
  const label = (quotaNames[resource] || [resource, resource])[en ? 1 : 0];
  return <div className={`access-quota${reached ? ' is-reached' : ''}`} data-quota={resource}>
    <div className="access-quota-head">
      <p className="access-quota-title">{label}: <strong>{usage.used} / {limited ? usage.limit : (en ? 'Unlimited' : 'មិនកំណត់')}</strong></p>
      {reached && <button type="button" className="access-quota-action" onClick={() => void feedback.quotaReached({ event, quota: { ...usage, resource, scope, requested: 1 } })}>{en ? 'Review this limit' : 'ពិនិត្យកម្រិតនេះ'}</button>}
    </div>
    {limited && <progress className="access-quota-bar" max={Math.max(1, usage.limit)} value={Math.min(usage.used, Math.max(1, usage.limit))} aria-label={label} />}
    {near && <p className="access-quota-note">{en ? 'This measures guest records, not people or seats.' : 'នេះជាចំនួនកំណត់ត្រាភ្ញៀវ មិនមែនជាចំនួនមនុស្ស ឬកៅអីទេ។'}</p>}
  </div>;
}
