// The site: Home (two buttons: the slides and the map), Slides, the Tool (map) and Code (plus the report, not linked).
// One page at a time, picked by the hash (site/route.ts). The map (MapLibre) and the slides load in their own chunks.
import { Suspense, lazy, useEffect } from 'react';
import { useRoute, type Page } from './site/route';
import { SiteHeader } from './site/Nav';
import Home from './site/Home';
import DocPage from './site/DocPage';
import Code from './site/Code';
import { NotebookView } from './site/Notebooks';
import Footer from './site/Footer';
import Aurora from './site/Aurora';
import { NOTEBOOKS } from './site/config';

const ExplorePage = lazy(() => import('./explore/ExplorePage'));
const Slides = lazy(() => import('./site/Slides'));

const TITLE: Record<Page, string> = {
  home: 'Backyard homes for Pennsylvania',
  slides: 'Slides',
  map: 'Tool',
  notebooks: 'Code',
  report: 'Report',
};

export default function App() {
  const { page, sub } = useRoute();
  const notebook = page === 'notebooks' && sub ? NOTEBOOKS.find((n) => n.id === sub) : undefined;

  useEffect(() => {
    const name = notebook ? `Notebook ${notebook.n}: ${notebook.title}` : TITLE[page];
    document.title = page === 'home' && !notebook ? name : `${name} · ADUs in Pennsylvania`;
  }, [page, notebook]);
  // A new page starts at its top. (Newer browsers return a promise from scrollTo: keep it out of the effect's return.)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page, sub]);

  if (page === 'slides')
    return (
      <>
        <Aurora />
        <Suspense fallback={<div className="grid h-dvh place-items-center"><span className="shimmer-text text-body font-medium">Loading the slides…</span></div>}>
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

  // A notebook fills the window under the bar, with no footer.
  if (notebook)
    return (
      <div className="flex h-dvh flex-col">
        <Aurora />
        <SiteHeader />
        <NotebookView nb={notebook} />
      </div>
    );

  return (
    <div className="flex min-h-dvh flex-col">
      <Aurora />
      <SiteHeader />
      <main className="flex-1">
        {page === 'home' && <Home />}
        {page === 'report' && <DocPage page={page} />}
        {page === 'notebooks' && <Code />}
      </main>
      <Footer />
    </div>
  );
}
