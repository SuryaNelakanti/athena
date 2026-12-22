import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import { Link } from '@tanstack/react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Trace } from '../../types';
import type { buildRequestChartData } from './metrics';

export function HourlyChart({
    title, data, field,
}: {
    title: string;
    data: ReturnType<typeof buildRequestChartData>;
    field: 'requests' | 'latency';
}) {
    return (
        <section className="min-w-0 rounded-lg border border-border-base bg-panel p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-text-main">{title}</h3>
            <div className="mt-4 h-40 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ right: 8 }}>
                        <CartesianGrid stroke="var(--border-base)" vertical={false} />
                        <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} minTickGap={24} />
                        <YAxis width={36} stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={field === 'latency'} />
                        <Tooltip
                            cursor={{ fill: 'var(--bg-panel-hover)' }}
                            contentStyle={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-base)', borderRadius: 6, fontSize: 12 }}
                            labelStyle={{ color: 'var(--text-main)' }}
                            itemStyle={{ color: 'var(--text-main)' }}
                        />
                        <Bar dataKey={field} name={title} fill="var(--accent-primary)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
}

const traceTime = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function RecentTraces({ traces, error }: { traces: Trace[]; error: string | null }) {
    return (
        <section className="min-w-0 rounded-lg border border-border-base bg-panel" aria-labelledby="recent-traces-title">
            <div className="flex items-center justify-between gap-3 border-b border-border-base px-4 py-3 sm:px-5">
                <h2 id="recent-traces-title" className="text-sm font-semibold text-text-main">Recent traces</h2>
                <Link to="/logs" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    View logs <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                </Link>
            </div>
            {error ? <p role="alert" className="px-4 py-3 text-sm text-rose-600 dark:text-rose-400">{error}</p>
                : traces.length === 0 ? <p className="px-4 py-3 text-sm text-text-muted">No traces recorded.</p> : (
                    <ul className="divide-y divide-border-base">
                        {traces.map((trace) => (
                            <li key={trace.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_7rem_6rem_9rem] sm:px-5">
                                <Link to="/logs" search={{ trace_id: trace.id }} className="min-w-0 rounded-sm hover:underline">
                                    <span className="block truncate text-sm font-medium text-text-main">{trace.root_span?.attributes?.model || trace.root_span?.name || 'Trace'}</span>
                                    <span className="block truncate font-mono text-xs text-text-muted" title={trace.id}>{trace.id}</span>
                                </Link>
                                <span className={'inline-flex items-center gap-2 text-xs font-medium ' + (trace.status === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-text-muted')}>
                                    <span aria-hidden="true" className={'size-1.5 rounded-full ' + (trace.status === 'error' ? 'bg-rose-500' : trace.status === 'success' ? 'bg-emerald-500' : 'bg-slate-400')}/>
                                    {trace.status === 'error' ? 'Error' : trace.status === 'success' ? 'Success' : trace.status || 'Unknown'}
                                </span>
                                <span className="text-xs tabular-nums text-text-muted">{Math.round(trace.total_latency).toLocaleString()} ms</span>
                                <time className="text-xs tabular-nums text-text-muted" dateTime={new Date(trace.timestamp).toISOString()}>{traceTime.format(trace.timestamp)}</time>
                            </li>
                        ))}
                    </ul>
                )}
        </section>
    );
}
