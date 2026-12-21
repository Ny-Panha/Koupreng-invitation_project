import { useAdminLanguage } from '../../app/providers/AdminLanguageProvider';
import './AdminSkeleton.css';

function Shape({ className = '', style }) {
  return <div className={`admin-skeleton-shape ${className}`} style={style} />;
}

export function AdminSkeleton({ layout = 'table', label, rows = 5 }) {
  const { t } = useAdminLanguage();
  const safeRows = Math.min(10, Math.max(1, Number(rows) || 5));

  return (
    <div className="admin-loading" data-loading-layout={layout}>
      <p role="status">{label || t('common.loading')}</p>
      <div aria-hidden="true" className="admin-skeleton-stack">
        {layout === 'shell' ? (
          <div className="admin-skeleton-shell">
            <div className="admin-skeleton-shell-rail">
              <Shape style={{ width: '70%', height: '1.5rem' }} />
              {Array.from({ length: 6 }, (_, i) => (
                <Shape key={i} style={{ height: '2.25rem', borderRadius: '0.65rem' }} />
              ))}
            </div>
            <div className="admin-skeleton-shell-main">
              <div className="admin-skeleton-toolbar">
                <Shape style={{ width: '12rem', height: '1.75rem' }} />
                <Shape className="admin-skeleton-action" />
              </div>
              <div className="admin-skeleton-grid admin-skeleton-grid--4">
                {Array.from({ length: 4 }, (_, i) => (
                  <div className="admin-skeleton-card" key={i}>
                    <Shape className="admin-skeleton-sub" />
                    <Shape className="admin-skeleton-value" />
                  </div>
                ))}
              </div>
              <Shape className="admin-skeleton-chart" />
            </div>
          </div>
        ) : layout === 'studio' ? (
          <div className="admin-skeleton-studio">
            <div className="admin-skeleton-toolbar">
              <Shape style={{ width: 'min(13rem, 50%)', height: '1.75rem' }} />
              <Shape className="admin-skeleton-action" />
            </div>
            <div className="admin-skeleton-studio-workspace">
              <div className="admin-skeleton-studio-panel">
                {Array.from({ length: 5 }, (_, i) => <Shape key={i} style={{ height: '2.75rem' }} />)}
              </div>
              <div className="admin-skeleton-studio-canvas"><Shape /></div>
              <div className="admin-skeleton-studio-panel">
                <Shape style={{ width: '60%' }} />
                {Array.from({ length: 4 }, (_, i) => <Shape key={i} style={{ height: '2.75rem' }} />)}
              </div>
            </div>
          </div>
        ) : layout === 'dashboard' ? (
          <>
            <div className="admin-skeleton-banner">
              <div style={{ display: 'grid', gap: '0.45rem', flex: '1 1 16rem' }}>
                <Shape style={{ width: '42%', height: '1.15rem' }} />
                <Shape style={{ width: '68%', height: '0.85rem' }} />
              </div>
              <Shape className="admin-skeleton-action" />
            </div>
            <div className="admin-skeleton-grid admin-skeleton-grid--4">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="admin-skeleton-card" key={i}>
                  <Shape className="admin-skeleton-sub" />
                  <Shape className="admin-skeleton-value" />
                  <Shape style={{ width: '48%', height: '0.75rem' }} />
                </div>
              ))}
            </div>
            <div className="admin-skeleton-grid admin-skeleton-grid--2">
              <Shape className="admin-skeleton-chart" />
              <div className="admin-skeleton-table">
                {Array.from({ length: 4 }, (_, i) => (
                  <div className="admin-skeleton-row" key={i}>
                    <Shape />
                    <Shape />
                    <Shape />
                    <Shape />
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : layout === 'reports' ? (
          <>
            <div className="admin-skeleton-grid admin-skeleton-grid--4">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="admin-skeleton-card" key={i}>
                  <Shape className="admin-skeleton-sub" />
                  <Shape className="admin-skeleton-value" />
                </div>
              ))}
            </div>
            <div className="admin-skeleton-grid admin-skeleton-grid--2">
              <Shape className="admin-skeleton-chart" />
              <Shape className="admin-skeleton-chart" />
            </div>
            <div className="admin-skeleton-table">
              <div className="admin-skeleton-table-head">
                <Shape /><Shape /><Shape /><Shape />
              </div>
              {Array.from({ length: 4 }, (_, i) => (
                <div className="admin-skeleton-row" key={i}>
                  <Shape /><Shape /><Shape /><Shape />
                </div>
              ))}
            </div>
          </>
        ) : layout === 'user-detail' ? (
          <>
            <div className="admin-skeleton-profile">
              <Shape className="admin-skeleton-avatar" />
              <div style={{ display: 'grid', gap: '0.45rem', flex: '1 1 14rem' }}>
                <Shape style={{ width: '11rem', height: '1.25rem' }} />
                <Shape style={{ width: '15rem', height: '0.85rem' }} />
              </div>
              <Shape className="admin-skeleton-action" />
            </div>
            <div className="admin-skeleton-chips">
              {Array.from({ length: 4 }, (_, i) => (
                <Shape key={i} className="admin-skeleton-chip" />
              ))}
            </div>
            <div className="admin-skeleton-grid admin-skeleton-grid--2">
              {Array.from({ length: 2 }, (_, i) => (
                <div className="admin-skeleton-card" key={i}>
                  <Shape className="admin-skeleton-title" />
                  <Shape className="admin-skeleton-sub" />
                  <Shape style={{ width: '88%' }} />
                </div>
              ))}
            </div>
          </>
        ) : layout === 'payments' ? (
          <>
            <div className="admin-skeleton-grid admin-skeleton-grid--4">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="admin-skeleton-card" key={i}>
                  <Shape className="admin-skeleton-sub" />
                  <Shape className="admin-skeleton-value" />
                </div>
              ))}
            </div>
            <div className="admin-skeleton-chips">
              {Array.from({ length: 5 }, (_, i) => (
                <Shape key={i} className="admin-skeleton-chip" />
              ))}
            </div>
            <div className="admin-skeleton-table">
              <div className="admin-skeleton-table-head">
                <Shape /><Shape /><Shape /><Shape />
              </div>
              {Array.from({ length: safeRows }, (_, i) => (
                <div className="admin-skeleton-row" key={i}>
                  <Shape /><Shape /><Shape /><Shape />
                </div>
              ))}
            </div>
          </>
        ) : layout === 'system-logs' ? (
          <>
            <div className="admin-skeleton-toolbar">
              <div className="admin-skeleton-chips">
                {Array.from({ length: 4 }, (_, i) => (
                  <Shape key={i} className="admin-skeleton-chip" />
                ))}
              </div>
              <Shape className="admin-skeleton-search" />
            </div>
            <div className="admin-skeleton-table">
              {Array.from({ length: safeRows }, (_, i) => (
                <div className="admin-skeleton-log-row" key={i}>
                  <Shape style={{ height: '0.8rem' }} />
                  <Shape style={{ height: '1.25rem', borderRadius: '999px' }} />
                  <Shape style={{ height: '0.85rem' }} />
                  <Shape style={{ height: '0.8rem' }} />
                </div>
              ))}
            </div>
          </>
        ) : layout === 'notifications' || layout === 'operations' ? (
          <>
            <div className="admin-skeleton-toolbar">
              <Shape className="admin-skeleton-search" />
              <div className="admin-skeleton-chips">
                <Shape className="admin-skeleton-chip" />
                <Shape className="admin-skeleton-chip" />
              </div>
            </div>
            <div className="admin-skeleton-grid admin-skeleton-grid--2">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="admin-skeleton-card" key={i}>
                  <Shape className="admin-skeleton-title" />
                  <Shape className="admin-skeleton-sub" />
                  <Shape style={{ width: '42%' }} />
                </div>
              ))}
            </div>
          </>
        ) : layout === 'chart' ? (
          <Shape className="admin-skeleton-chart" />
        ) : layout === 'template' || layout === 'pricing' ? (
          <div className="admin-skeleton-grid">
            {Array.from({ length: 3 }, (_, i) => (
              <div className="admin-skeleton-card" key={i}>
                {layout === 'template' && <Shape className="admin-skeleton-image" />}
                <Shape className="admin-skeleton-title" />
                <Shape className="admin-skeleton-value" />
                <Shape className="admin-skeleton-sub" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="admin-skeleton-toolbar">
              <Shape className="admin-skeleton-search" />
              <div className="admin-skeleton-chips">
                <Shape className="admin-skeleton-chip" />
                <Shape className="admin-skeleton-chip" />
              </div>
            </div>
            <div className="admin-skeleton-table">
              <div className="admin-skeleton-table-head">
                <Shape /><Shape /><Shape /><Shape />
              </div>
              {Array.from({ length: safeRows }, (_, i) => (
                <div className="admin-skeleton-row" key={i}>
                  <Shape /><Shape /><Shape /><Shape />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function RefreshStatus({ active, error = false, onRetry }) {
  const { lang } = useAdminLanguage();
  if (error) {
    return (
      <div role="alert" className="admin-refresh-status">
        <p>{lang === 'en' ? 'Refresh failed. Previously verified records remain visible.' : 'មិនអាចធ្វើបច្ចុប្បន្នភាពបានទេ។ កំណត់ត្រាមុននៅតែបង្ហាញ។'}</p>
        {onRetry && (
          <button type="button" className="btn btn-ghost" onClick={onRetry}>
            {lang === 'en' ? 'Retry' : 'ព្យាយាមម្ដងទៀត'}
          </button>
        )}
      </div>
    );
  }
  return active ? (
    <p role="status" className="admin-refresh-status">
      {lang === 'en' ? 'Refreshing… Existing records remain visible.' : 'កំពុងធ្វើបច្ចុប្បន្នភាព… កំណត់ត្រាមុននៅតែបង្ហាញ។'}
    </p>
  ) : null;
}
