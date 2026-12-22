import { useMemo, useState } from 'react';
import { ArrowPathIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui';
import { PageHeader } from '../layouts/PageHeader';
import { useProject } from '../contexts/ProjectContext';
import { HourlyChart, RecentTraces } from '../features/dashboard/ActivityPanels';
import { FirstRequest } from '../features/dashboard/FirstRequest';
import { buildRequestChartData, calculateDashboardStats } from '../features/dashboard/metrics';
import { useDashboardData } from '../features/dashboard/useDashboardData';
import { useDashboardChartBuilder } from '../features/dashboard/useDashboardChartBuilder';
import { MonitorChartGrid } from '../features/dashboard/MonitorChartGrid';
import { DashboardChartBuilder } from '../features/dashboard/DashboardChartBuilder';

function ProjectDashboard({ projectId, projectName }: { projectId: string; projectName: string }) {
    const [showRequestResult, setShowRequestResult] = useState(false);
    const {
        logs, loading, hasLoadedActivity, logsError, traces, tracesError, refreshActivity,
        charts, chartsError, chartData, chartErrors, chartLoading, refreshCharts, deleteChart,
    } = useDashboardData(projectId);
    const builder = useDashboardChartBuilder({ projectId, refreshCharts });
    const stats = useMemo(() => calculateDashboardStats(logs), [logs]);
    const hourly = useMemo(() => buildRequestChartData(logs), [logs]);
    const isFresh = hasLoadedActivity && !logsError && !tracesError && logs.length === 0 && traces.length === 0;
    const hasActivity = logs.length > 0 || traces.length > 0;
    const metrics = [
        { label: 'Requests', value: stats.totalRequests.toLocaleString() },
        { label: 'Avg. latency', value: logs.some((log) => log.latency_ms != null) ? stats.avgLatency.toFixed(0) + ' ms' : '—' },
        { label: 'Estimated cost', value: logs.some((log) => log.cost != null) ? '$' + stats.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '—' },
        { label: 'Error rate', value: logs.length ? stats.errorRate.toFixed(2) + '%' : '—' },
    ];

    return (
        <div className="flex h-full min-h-0 flex-col bg-app">
            <PageHeader
                title="Dashboard"
                subtitle={projectName}
                actions={
                    <Button size="sm" disabled={loading} onClick={() => { refreshActivity(); void refreshCharts(); }}>
                        <ArrowPathIcon className="size-4" aria-hidden="true" /> Refresh
                    </Button>
                }
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-6">
                    {!hasLoadedActivity && <p role="status" className="text-sm text-text-muted">Loading project activity…</p>}
                    {logsError && <p role="alert" className="rounded-md border border-rose-500/30 p-3 text-sm text-rose-600 dark:text-rose-400">{logsError}</p>}
                    {(isFresh || showRequestResult) && (
                        <FirstRequest projectId={projectId} onComplete={() => { setShowRequestResult(true); refreshActivity(); }} />
                    )}

                    {hasActivity && !logsError && (
                        <section className="space-y-3" aria-labelledby="activity-title" aria-busy={loading}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h2 id="activity-title" className="text-base font-semibold text-text-main">Request activity</h2>
                                <span className="text-xs text-text-muted">Last 24 hours{logs.length === 5000 ? ' · latest 5,000 requests' : ''}</span>
                            </div>
                            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border-base bg-border-base sm:grid-cols-4">
                                {metrics.map(({ label, value }) => (
                                    <div key={label} className="min-w-0 bg-panel px-4 py-3 sm:px-5">
                                        <dt className="text-xs font-medium text-text-muted">{label}</dt>
                                        <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-text-main">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                            {logs.length ? (
                                <div className="grid gap-3 md:grid-cols-2">
                                    <HourlyChart title="Requests per hour" data={hourly} field="requests" />
                                    <HourlyChart title="P95 latency (ms)" data={hourly} field="latency" />
                                </div>
                            ) : <p className="text-sm text-text-muted">No requests in the last 24 hours.</p>}
                        </section>
                    )}

                    {(hasActivity || tracesError) && <RecentTraces traces={traces} error={tracesError} />}

                    <section aria-labelledby="custom-charts-title" className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 id="custom-charts-title" className="text-base font-semibold text-text-main">Custom charts</h2>
                            <Button variant="secondary" size="sm" onClick={builder.openChartBuilder}>
                                <PlusIcon className="size-4" aria-hidden="true" /> Add Chart
                            </Button>
                        </div>
                        {chartsError && <p role="alert" className="rounded-md border border-rose-500/30 p-3 text-sm text-rose-600 dark:text-rose-400">{chartsError}</p>}
                        {builder.showChartBuilder && (
                            <DashboardChartBuilder
                                chartMode={builder.chartMode}
                                newChart={builder.newChart}
                                guidedConfig={builder.guidedConfig}
                                guidedMetric={builder.guidedMetric}
                                guidedSummary={builder.guidedSummary}
                                previewQueryText={builder.previewQueryText}
                                previewRows={builder.previewRows}
                                previewError={builder.previewError}
                                previewLoading={builder.previewLoading}
                                chartError={builder.chartError}
                                isEditing={Boolean(builder.editingChartId)}
                                onModeChange={builder.setChartMode}
                                onChartChange={builder.updateChartDraft}
                                onGuidedConfigChange={builder.updateGuidedConfig}
                                onApplyTemplate={builder.handleApplyTemplate}
                                onPreview={builder.handlePreviewChart}
                                onSave={builder.handleSaveChart}
                                onCancel={builder.closeChartBuilder}
                            />
                        )}
                        <MonitorChartGrid
                            charts={charts}
                            dataByChartId={chartData}
                            errorsByChartId={chartErrors}
                            loading={chartLoading}
                            onEdit={builder.handleEditChart}
                            onDelete={(chartId) => { if (confirm('Delete this chart?')) void deleteChart(chartId); }}
                        />
                    </section>
                </div>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { currentProject } = useProject();
    if (currentProject) {
        return <ProjectDashboard projectId={currentProject.id} projectName={currentProject.name} />;
    }

    return (
        <div className="h-full bg-app">
            <PageHeader title="Dashboard" />
            <p className="px-6 py-5 text-sm text-text-muted" role="status">
                Select a project to view its activity.
            </p>
        </div>
    );
}
