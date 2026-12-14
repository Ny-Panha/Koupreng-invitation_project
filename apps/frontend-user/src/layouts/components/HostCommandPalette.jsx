import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { eventsApi } from '@/features/events/api/eventsApi';
import { backendEventId, eventPath } from '@/features/events/workspace/eventRoutes';
import { ALL_EVENT_LINKS } from '@/features/events/workspace/eventNavigationModel';
import { recentEventModule } from '@/features/events/workspace/recentEventModule';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import Modal from '@/shared/ui/Modal';

export default function HostCommandPalette({ onClose }) {
  const copy = useUiCopy();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentEvent = pathname.match(/^\/app\/events\/(\d+)(?:\/|$)/)?.[1];
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [events, setEvents] = useState(null);
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState(0);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    let activeRequest = true;
    eventsApi.listMine().then(items => { if (activeRequest) setEvents(Array.isArray(items) ? items : []); })
      .catch(() => { if (activeRequest) setFailed(true); });
    return () => { activeRequest = false; };
  }, [request]);

  const pages = [
    ['/app/events', copy('កម្មវិធីរបស់ខ្ញុំ', 'My events')],
    ['/app/events/new', copy('បង្កើតកម្មវិធី', 'Create event')],
    ['/templates/browse', copy('គំរូធៀបអញ្ជើញ', 'Browse templates')],
    ['/app/packages', copy('កញ្ចប់សេវា', 'Packages')],
    ['/app/notifications', copy('ការជូនដំណឹង', 'Notifications')],
    ['/app/profile', copy('គណនីរបស់ខ្ញុំ', 'Profile')],
    ['/app/profile#preferences', copy('ការកំណត់ការបង្ហាញ', 'Display preferences')],
  ];
  const sorted = [...(events || [])].sort((left, right) => Number(String(right.id) === currentEvent) - Number(String(left.id) === currentEvent));
  const eventCommands = sorted.flatMap(event => {
    const id = backendEventId(event);
    if (!id) return [];
    const name = event.title || copy('កម្មវិធី', 'Event');
    const items = [[eventPath(id), name]];
    if (!event.shared) {
      const recent = recentEventModule(user?.id || user?.userId, id);
      for (const item of ALL_EVENT_LINKS.filter(link => ['invitation','guests','rsvp','seating','budget','delivery'].includes(link.path) || link.path === recent)) {
        const label = copy(item.km, item.en);
        items.push([eventPath(id, item.path), name + ' · ' + (recent === item.path ? copy('បន្ត ', 'Resume ') : '') + label]);
      }
    }
    return items;
  });
  const phrase = query.trim().normalize('NFC').toLocaleLowerCase();
  const results = (currentEvent ? [...eventCommands, ...pages] : [...pages, ...eventCommands])
    .filter(([, label]) => label.normalize('NFC').toLocaleLowerCase().includes(phrase)).slice(0, 30);
  const select = path => {
    if (!path) return;
    onClose();
    if (path !== pathname) navigate(path);
  };
  const handleKeys = event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      select(results[active]?.[0]);
    }
    if (results.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next = (active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
      setActive(next);
      list.current?.children[next]?.scrollIntoView({ block: 'nearest' });
    }
  };
  const title = copy('ស្វែងរកទំព័រ និងកម្មវិធី', 'Find a page or event');
  return <Modal isOpen onClose={onClose} title={title} initialFocusRef={input} backdropClassName="host-command-backdrop">
    <div className="host-command-content">
      <input ref={input} type="search" value={query} onChange={event => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={handleKeys} role="combobox" aria-label={title} aria-autocomplete="list" aria-expanded="true"
        aria-controls="host-command-results" aria-activedescendant={results[active] ? 'host-command-' + active : undefined} />
      <div id="host-command-results" role="listbox" aria-label={title} className="host-command-results" ref={list}>
        {results.map(([path, label], index) => <div key={path} id={'host-command-' + index} role="option"
          aria-selected={index === active} onMouseMove={() => setActive(index)} onMouseDown={event => event.preventDefault()}
          onClick={() => select(path)}>{label}</div>)}
      </div>
      {failed ? <button type="button" className="workspace-button" onClick={() => { setFailed(false); setRequest(value => value + 1); }}>{copy('ផ្ទុកកម្មវិធីម្ដងទៀត', 'Retry loading events')}</button>
        : !events ? <p role="status">{copy('កំពុងផ្ទុកកម្មវិធី…', 'Loading events…')}</p>
          : !results.length && <p role="status">{copy('រកមិនឃើញទំព័រ ឬកម្មវិធី', 'No matching pages or events')}</p>}
    </div>
  </Modal>;
}
