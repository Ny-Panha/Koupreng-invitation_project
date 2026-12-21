import { createContext, useContext } from 'react';

export const WeddingDemoContext = createContext(null);

export function useWeddingDemoVariant() {
  return useContext(WeddingDemoContext);
}
