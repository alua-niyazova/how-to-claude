import { useEffect, useRef } from 'react'
import { trackScreenLoadTime, trackQueryCacheHit } from './events'

export function useScreenLoadTimer(screenName: string, isLoaded: boolean) {
  const startRef = useRef(Date.now())
  const reportedRef = useRef(false)

  useEffect(() => {
    if (isLoaded && !reportedRef.current) {
      reportedRef.current = true
      const duration = Date.now() - startRef.current
      trackScreenLoadTime(screenName, duration)
    }
  }, [screenName, isLoaded])
}

export function useQueryCacheObserver(queryKey: string, dataUpdatedAt: number, isFetching: boolean) {
  const prevUpdatedAtRef = useRef(dataUpdatedAt)

  useEffect(() => {
    if (!isFetching && dataUpdatedAt > 0 && dataUpdatedAt === prevUpdatedAtRef.current) {
      trackQueryCacheHit(queryKey)
    }
    prevUpdatedAtRef.current = dataUpdatedAt
  }, [queryKey, dataUpdatedAt, isFetching])
}
