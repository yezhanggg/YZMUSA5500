// The site: Home (two buttons: the slides and the map), Slides, the Tool (map) and Code (plus the report, not linked).
// One page at a time, picked by the hash (site/route.ts). The map (MapLibre), the slides and Code load in their own
// chunks.
import { Suspense, lazy, useEffect } from 'react';
import { useRoute, type Page } from './site/route';
import ToolNav from './site/ToolNav';
import Home from './site/Home';
import DocPage from './site/DocPage';
import Footer from './site/Footer';
import Aurora from './site/Aurora';

const ExplorePage = lazy(() => import('./explore/ExplorePage'));
const Slides = lazy(() => import('./site/Slides'));
const Code = lazy(() => import('./site/Code'));

const TITLE: Record<Page, string> = {
  home: 'Backyard homes for Pennsylvania',
  slides: 'Slides',
  map: 'Tool',
  notebooks: 'Code & GitHub',
  report: 'Report',
};

export default function App() {
  const { page, sub } = useRoute();

  useEffect(() => {
    document.title = page === 'home' ? TITLE.home : `${TITLE[page]} · ADUs in Pennsylvania`;
  }, [page]);
  // A new page starts at its top. (Newer browsers return a promise from scrollTo: keep it out of the effect's return.)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page, sub]);

  if (page === 'slides')
    return (
      <>
        <Aurora />
        <Suspense fallback={<div className="h-dvh" />}>
          <Slides sub={sub} />
        </Suspense>
      </>
    );

  if (page === 'map')
    return (
      <div className="relative h-dvh w-full overflow-hidden bg-[#eef0f2]">
        <Suspense
          fallback={
            <div className="grid h-full place-items-center">
              <span className="shimmer-text text-body font-medium">Loading the map…</span>
            </div>
          }
        >
          <ExplorePage />
        </Suspense>
      </div>
    );

  // Home is one screen with no scroll and no footer.
  if (page === 'home')
    return (
      // The menu pill floats at the top centre, as on the Tool page. The page starts under it.
      <div className="flex h-dvh flex-col overflow-hidden pt-[72px]">
        <Aurora />
        <ToolNav active="home" fold={false} />
        <main className="min-h-0 flex-1">
          <Home />
        </main>
      </div>
    );

  return (
    // The menu pill floats at the top centre, as on Home and the Tool page. The page starts under it.
    <div className="flex min-h-dvh flex-col pt-[72px]">
      <Aurora />
      <ToolNav active={page} fold={false} />
      <main className="flex-1">
        {page === 'report' && <DocPage page={page} />}
        {page === 'notebooks' && (
          // #/notebooks/<section id> opens Code at that section (the old #/notebooks/<notebook id> opens it at the top).
          <Suspense fallback={<div className="min-h-dvh" />}>
            <Code sub={sub} />
          </Suspense>
        )}
      </main>
      <Footer />
    </div>
  );
}
