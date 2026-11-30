import { useState } from 'react';

// For complete collections already loaded by their existing API. Server pages use
// their authoritative total and query instead of slicing a fetched page again.
export function useCollectionPage(items, filterKey = '', initialSize = 25) {
  const [state, setState] = useState({ key: filterKey, page: 0, size: initialSize });
  const page = Math.min(state.key === filterKey ? state.page : 0, Math.max(0, Math.ceil(items.length / state.size) - 1));
  return {
    visible: items.slice(page * state.size, (page + 1) * state.size),
    pagination: { page, size: state.size, total: items.length,
      onPageChange: value => setState(current => ({ ...current, key: filterKey, page: value })),
      onSizeChange: size => setState({ key: filterKey, page: 0, size }) },
  };
}
