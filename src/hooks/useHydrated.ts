import { useEffect, useState } from 'react';
import { useBoardStore } from '../store/boardStore';

/** True once persisted state has been loaded from IndexedDB. */
export const useHydrated = (): boolean => {
  const [hydrated, setHydrated] = useState(() => useBoardStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useBoardStore.persist.onFinishHydration(() => setHydrated(true));
    if (useBoardStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);
  return hydrated;
};
