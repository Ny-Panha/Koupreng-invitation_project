import { Link } from "react-router-dom";
import { ArrowLeft, UserRound, ShieldCheck, Bell, Receipt, ArrowUpRight } from 'lucide-react';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import './AccountSettingsLayout.css';

export default function AccountSettingsLayout({ active, children }) {
  const copy = useUiCopy();
  const links = [
    ['profile','/app/profile',UserRound,copy('ព័ត៌មានផ្ទាល់ខ្លួន', 'Personal details')],
    ['security','/app/change-password',ShieldCheck,copy('សុវត្ថិភាពគណនី', 'Account security')],
    ['notifications','/app/notifications',Bell,copy('ការជូនដំណឹង', 'Notifications')],
    ['payments','/app/payments',Receipt,copy('ប្រវត្តិទូទាត់', 'Payment history')],
  ];
  return <main className="account-settings-layout">
    <aside className="account-settings-sidebar">
      <Link className="account-settings-back" to="/app/events"><ArrowLeft size={16} aria-hidden="true" />{copy('កម្មវិធីរបស់ខ្ញុំ', 'My events')}</Link>
      <nav aria-label={copy('ការកំណត់គណនី', 'Account settings')}>
        {links.map(([key,href,Icon,label]) => <Link to={href} key={key} aria-current={active === key ? 'page' : undefined}><Icon size={19} strokeWidth={1.6} aria-hidden="true" />{label}</Link>)}
      </nav>
      <div className="account-settings-help"><h2>{copy('ត្រូវការជំនួយ?', 'Need a hand?')}</h2><p>{copy('ក្រុម Koupreng អាចជួយអ្នកជាមួយគណនីរបស់អ្នក។', 'Get help with your Koupreng account.')}</p><Link to="/contact">{copy('ទាក់ទងមកយើង', 'Contact us')}<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    </aside>
    <div className="account-settings-content">{children}</div>
  </main>;
}
