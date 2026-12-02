import { useEffect, useState } from 'react'

export type Route =
  | 'calculator'
  | 'layout'
  | 'materials'
  | 'whatif'
  | 'camera'
  | 'studio'
  | 'advisor'
  | 'projects'
  | 'account'
  | 'login'
  | 'subscription'

const ROUTES: Route[] = [
  'calculator',
  'layout',
  'materials',
  'whatif',
  'camera',
  'studio',
  'advisor',
  'projects',
  'account',
  'login',
  'subscription',
]

function parse(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').split('?')[0]
  return (ROUTES as string[]).includes(clean) ? (clean as Route) : 'calculator'
}

/** Minimal hash router so the app works as a PWA and inside the Android webview. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() =>
    parse(typeof window === 'undefined' ? '' : window.location.hash),
  )

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = (r: Route) => {
    window.location.hash = `#/${r}`
    setRoute(r)
  }

  return [route, navigate]
}
