import { QueryClient } from '@tanstack/react-query'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { del, get, set } from 'idb-keyval'
import { toAppError } from '@/lib/errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 1000 * 60 * 60 * 24 * 7, // mantém 7 dias (para abrir offline)
      retry: (count, err) => {
        const kind = toAppError(err).kind
        return kind !== 'auth' && kind !== 'offline' && count < 2
      },
      refetchOnWindowFocus: true,
      networkMode: 'offlineFirst',
    },
    mutations: { networkMode: 'always' },
  },
})

/** Persistência no IndexedDB: as listas abrem mesmo sem internet. */
export const persister = createAsyncStoragePersister({
  storage: {
    getItem: (k) => get<string>(k).then((v) => v ?? null),
    setItem: (k, v) => set(k, v),
    removeItem: (k) => del(k),
  },
  key: 'pipoca-cache-v1',
  throttleTime: 1500,
})
