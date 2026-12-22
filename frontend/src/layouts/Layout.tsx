import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from '@tanstack/react-router';
import {
  Squares2X2Icon, ListBulletIcon, BeakerIcon, CircleStackIcon, Cog6ToothIcon,
  CommandLineIcon, ClipboardDocumentCheckIcon, MoonIcon, SunIcon, ChevronLeftIcon,
  ChevronRightIcon, QueueListIcon, UsersIcon, MagnifyingGlassIcon, Bars3Icon,
  XMarkIcon, ChevronUpDownIcon, ClockIcon, ArrowTurnDownLeftIcon,
} from '@heroicons/react/24/outline';
import type { Project } from '../types';

const pages = [
  ['Overview', '/overview', Squares2X2Icon, 'Workspace'],
  ['Playgrounds', '/labs', CommandLineIcon, 'Workspace'],
  ['Logs', '/logs', ListBulletIcon, 'Observe'],
  ['Runs', '/runs', QueueListIcon, 'Observe'],
  ['Datasets', '/datasets', CircleStackIcon, 'Evaluate'],
  ['Experiments', '/experiments', BeakerIcon, 'Evaluate'],
  ['Review', '/review', ClipboardDocumentCheckIcon, 'Team'],
  ['Collaboration', '/collaboration', UsersIcon, 'Team'],
  ['Settings', '/settings', Cog6ToothIcon, 'Configuration'],
] as const;

interface Props {
  children: React.ReactNode;
  projects: Project[];
  currentProject: Project;
  onProjectChange: (project: Project) => void;
}

export default function Layout({ children, projects, currentProject, onProjectChange }: Props) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [compact, setCompact] = useState(() => localStorage.getItem('athena-compact') === 'yes');
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const palette = useRef<HTMLDialogElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const demo = location.hostname.endsWith('.onrender.com');
  const matches = pages.filter(([name, , , group]) =>
    (name + ' ' + group + (name === 'Settings' ? ' providers models appearance keys' : '')).toLowerCase().includes(query.trim().toLowerCase()));
  const openPalette = () => {
    drawer.current?.close();
    setQuery('');
    setCursor(0);
    palette.current?.showModal();
    palette.current?.querySelector('input')?.focus();
  };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('[role=dialog]')) {
        event.preventDefault();
        openPalette();
      }
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, []);
  const go = (to: typeof pages[number][1]) => {
    drawer.current?.close();
    palette.current?.close();
    void navigate({ to, search: {} });
  };
  const theme = () => {
    document.documentElement.classList.toggle('dark', !dark);
    localStorage.setItem('athena-theme', dark ? 'light' : 'dark');
    setDark(!dark);
  };
  const rail = (mobile: boolean) => {
    const narrow = !mobile && compact;
    return <div className={'rail' + (narrow ? ' compact' : '')}>
      <div className="flex items-center gap-2.5 px-2 h-16 shrink-0">
        <svg viewBox="0 0 32 32" width="29" height="29" aria-hidden="true">
          <path fill="#94afff" d="M1 28 14 4h5L6 28zM12 28l9-17 10 17h-6l-4-7-4 7z"/>
        </svg>
        {!narrow && <strong className="text-[21px] tracking-tight font-semibold">Athena</strong>}
        {mobile && <button aria-label="Close navigation" className="ml-auto p-2" onClick={() => drawer.current?.close()}><XMarkIcon width={19}/></button>}
      </div>
      {!narrow && <label className="project-switch">
        <span aria-hidden="true">{currentProject.name.slice(0,1).toUpperCase()}</span>
        <select aria-label="Current project" value={currentProject.id} onChange={event => {
          const next = projects.find(project => project.id === event.target.value);
          if (next) { localStorage.setItem('athena-project',next.id); onProjectChange(next); go('/overview'); }
        }}>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select>
        <ChevronUpDownIcon width={16} className="pointer-events-none"/>
      </label>}
      <button className="rail-item mt-2" aria-label="Jump to page" title="Jump to page (Ctrl K)" onClick={openPalette}>
        <MagnifyingGlassIcon/>{!narrow && <>Jump to<kbd className="ml-auto text-[11px]">Ctrl K</kbd></>}
      </button>
      <nav aria-label="Workspace" className="flex-1 overflow-y-auto pb-4">
        {pages.map(([name,path,Icon,group],i) => <React.Fragment key={path}>
          {pages[i-1]?.[3] !== group && (narrow ? <hr className="my-2 border-white/10"/> : <div className="rail-heading">{group}</div>)}
          <button className="rail-item" aria-label={name} title={narrow ? name : undefined}
            aria-current={pathname === path || pathname.startsWith(path+'/') ? 'page' : undefined}
            onClick={() => go(path)}><Icon/>{!narrow && name}</button>
        </React.Fragment>)}
      </nav>
      {demo && !narrow && <div className="px-2 py-3 text-xs text-[#a8afbf] leading-5">
        <div className="flex gap-2 items-center text-[#dce2ef] font-medium"><ClockIcon width={15}/>Temporary demo</div>
        Data resets after sleep or restart. Use mock data only.
      </div>}
      <div className="border-t border-white/10 py-2 flex flex-wrap">
        <button className="rail-item flex-1" aria-label="Toggle Theme" title="Toggle theme" onClick={theme}>
          {dark ? <SunIcon/> : <MoonIcon/>}{!narrow && (dark ? 'Light mode' : 'Dark mode')}
        </button>
        {!mobile && <button className="rail-item !w-auto" aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => {
          localStorage.setItem('athena-compact', compact ? 'no' : 'yes'); setCompact(!compact);
        }}>{compact ? <ChevronRightIcon/> : <ChevronLeftIcon/>}</button>}
      </div>
    </div>;
  };
  return <div className="flex h-dvh overflow-hidden bg-app text-text-main font-sans">
    <aside className="hidden md:flex shrink-0">{rail(false)}</aside>
    <dialog ref={drawer} className="m-0 h-dvh max-h-none bg-transparent" onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>
      {rail(true)}
    </dialog>
    <div className="min-w-0 flex-1 flex flex-col">
      <div className="md:hidden flex items-center gap-3 bg-[#15181f] text-white p-2">
        <button className="p-2" aria-label="Open navigation" onClick={()=>drawer.current?.showModal()}><Bars3Icon width={21}/></button>
        <strong>Athena</strong><span className="truncate text-sm text-slate-300">{currentProject.name}</span>
        <button className="ml-auto p-2" aria-label="Find a page" onClick={openPalette}><MagnifyingGlassIcon width={19}/></button>
      </div>
      {demo && <div className={'bg-panel border-b border-border-base px-4 py-1.5 text-xs text-text-muted '+(compact?'':'md:hidden')}>Temporary demo · Data resets on sleep or restart.</div>}
      <main className="flex-1 min-h-0 overflow-auto" key={currentProject.id}>{children}</main>
    </div>
    <dialog ref={palette} aria-label="Jump to page" className="w-[min(480px,92vw)] bg-panel text-text-main rounded-xl shadow-2xl border border-border-base"
      onClick={event=>{if(event.target===palette.current)palette.current.close()}}>
      <div className="p-2">
        <div className="flex items-center gap-3 border-b border-border-base px-3 pb-2">
          <MagnifyingGlassIcon width={18}/>
          <input aria-label="Search pages" placeholder="Find a page…" className="flex-1 min-w-0 py-2 bg-transparent text-sm" value={query}
            onChange={e=>{setQuery(e.target.value);setCursor(0)}} onKeyDown={e=>{
              if (e.key==='Enter' && matches[cursor]) go(matches[cursor][1]);
              if (matches.length && ['ArrowUp','ArrowDown'].includes(e.key)) {
                e.preventDefault(); setCursor((cursor+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length);
              }
            }}/>
          <button className="p-1" aria-label="Close search" onClick={()=>palette.current?.close()}><XMarkIcon width={18}/></button>
        </div>
        {!matches.length && <p className="p-4 text-sm text-text-muted">No matching pages</p>}
        {matches.map(([name,path,Icon],i)=><button key={path} onClick={()=>go(path)}
          className={'flex items-center w-full gap-3 text-sm p-2.5 rounded-md hover:bg-panel-hover '+(cursor===i?'bg-primary-subtle text-primary':'')}>
          <Icon width={17}/>{name}{cursor===i && <ArrowTurnDownLeftIcon className="ml-auto" width={16}/>}
        </button>)}
      </div>
    </dialog>
  </div>;
}
