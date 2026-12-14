import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { LazyMotion, domAnimation, MotionConfig } from 'framer-motion'
import { Suspense } from 'react'
import Layout from './components/layout/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import CreativeLoader from './components/ui/CreativeLoader'
import { useDelayedVisible } from './hooks/useDelayedVisible'
// The route table and the lazy-loaded pages (lazyPage: reload once on a stale chunk; preload()).
import { ROUTES } from './routes'

/* Suspense renders this the instant a lazy route suspends, and unmounts it
   the instant the import resolves — useDelayedVisible(true, ...) means it
   only actually shows anything if that window lasts longer than the delay,
   so a fast chunk load never flashes the loader at all. */
function RouteLoadingFallback() {
  const show = useDelayedVisible(true, 200)
  return (
    <div className="min-h-screen flex items-center justify-center bg-tide-bg">
      {show && <CreativeLoader />}
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
    <HelmetProvider>
      {/* Framer Motion's light mode (2026-12-14, first load ~14 kB smaller): components are `m.*`, not
          `motion.*`, and LazyMotion supplies the feature set they use — domAnimation = animate/exit,
          variants, hover/tap/focus, whileInView. Not included: layout animations (layout, layoutId) and
          drag; the two sliding underlines use SlidingUnderline (CSS) instead. Loaded with the app,
          not later, so nothing on screen waits for it. `strict` makes a stray `motion.*` throw in
          development instead of silently loading the full library again.
          reducedMotion="user" makes every Framer Motion animation respect the OS "reduce motion"
          setting (the CSS media query in index.css covers only CSS animations). */}
      <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Layout>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              {ROUTES.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
      </MotionConfig>
      </LazyMotion>
    </HelmetProvider>
    </ErrorBoundary>
  )
}
