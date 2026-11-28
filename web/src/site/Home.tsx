// Home: the title and two doors. One opens the slides (why and how), the other opens the tool (the map). A line
// under them links the write-up (a Quarto site in writeup/) and the notebooks.
import { ArrowRight, Map as MapIcon, Presentation } from 'lucide-react';
import { href } from './route';
import { WRITEUP_URL } from './Nav';

const DOORS = [
  { to: href('slides'), icon: Presentation, title: 'Slides', text: 'Why this project and how it works. The House Bill and the method, in a few slides.', cta: 'View the slides', main: false },
  { to: href('map'), icon: MapIcon, title: 'Tool', text: "The interactive map. Switch between today's rules and the bill, and see where an ADU pays off.", cta: 'Open the tool', main: true },
];

export default function Home() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col justify-center px-4 py-14 sm:px-6 sm:py-20">
      <p className="text-small text-stone-500">MUSA 5500 Geospatial Data Science in Python · Fall 2026 · Ye Zhang</p>
      <h1 className="mt-3 max-w-3xl font-display text-[38px] font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-[56px]">Backyard homes for Pennsylvania?</h1>
      <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-slate-700 sm:text-[19px]">House Bill 2186 would allow a small backyard home (an ADU) on every home lot in the state. This project asks where they would actually get built.</p>

      <div className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-6">
        {DOORS.map((d) => (
          <a
            key={d.title}
            href={d.to}
            data-home-door={d.title.toLowerCase()}
            className={
              'group flex flex-col rounded-2xl p-6 ring-1 transition sm:p-8 ' +
              (d.main ? 'bg-violet-800 text-white ring-violet-800 hover:bg-violet-900' : 'bg-white text-slate-900 ring-stone-300 hover:ring-violet-400')
            }
          >
            <d.icon className={'h-9 w-9 ' + (d.main ? 'text-violet-200' : 'text-violet-700')} aria-hidden />
            <span className="mt-5 font-display text-[30px] font-semibold leading-none sm:text-[36px]">{d.title}</span>
            <span className={'mt-3 text-[16px] leading-snug sm:text-[17px] ' + (d.main ? 'text-violet-100' : 'text-slate-600')}>{d.text}</span>
            <span className={'mt-8 inline-flex items-center gap-2 text-[16px] font-semibold ' + (d.main ? 'text-white' : 'text-violet-800')}>
              {d.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </a>
        ))}
      </div>

      <p className="mt-8 text-[15px] text-slate-600">
        How it was made:{' '}
        <a href={WRITEUP_URL} className="font-semibold text-violet-800 underline decoration-violet-300 underline-offset-4 hover:decoration-violet-700">
          read the write-up
        </a>{' '}
        on data collection, analysis, visualization and results, or see the{' '}
        <a href={href('notebooks')} className="font-semibold text-violet-800 underline decoration-violet-300 underline-offset-4 hover:decoration-violet-700">
          notebooks and code
        </a>
        .
      </p>
    </div>
  );
}
