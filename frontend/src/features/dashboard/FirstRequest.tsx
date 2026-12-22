import { useState } from 'react';
import { ArrowRightIcon, PlayIcon, CommandLineIcon, ListBulletIcon, CircleStackIcon, BeakerIcon } from '@heroicons/react/24/outline';
import { Link } from '@tanstack/react-router';
import { Button } from '../../components/ui';
import { API_BASE_URL } from '../../lib/api';

export function FirstRequest({ projectId, onComplete }: { projectId: string; onComplete: () => void }) {
    const [prompt, setPrompt] = useState('Draft a one-sentence reply confirming a customer refund.');
    const [result, setResult] = useState<{ output: string; traceId: string | null }>();
    const [running, setRunning] = useState(false);
    const [error, setError] = useState('');

    async function runRequest() {
        if (running || !prompt.trim()) return;
        setRunning(true);
        setError('');
        try {
            const response = await fetch(`${API_BASE_URL}/v1/chat/completions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: 'mock',
                    model: 'mock-model-v1',
                    project_id: projectId,
                    stream: false,
                    temperature: 0,
                    messages: [{ role: 'user', content: prompt }],
                }),
            });
            if (!response.ok) throw new Error(`Request failed (HTTP ${response.status}).`);
            const body = await response.json();
            const output = body.choices?.[0]?.message?.content;
            if (typeof output !== 'string') throw new Error('The model returned no message.');
            setResult({ output, traceId: response.headers.get('X-Athena-Trace-ID') });
            onComplete();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Unable to run the request.');
        } finally {
            setRunning(false);
        }
    }

    return (
        <section className="grid overflow-hidden rounded-xl border border-border-base bg-panel lg:grid-cols-[minmax(220px,0.85fr)_minmax(0,1.35fr)]" aria-labelledby="first-request-title">
            <div className="guide-panel p-5 sm:p-8">
                <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-primary">
                    <CommandLineIcon width={17} /> Interactive walkthrough
                </div>
                <h2 id="first-request-title" className="mt-4 text-[28px] leading-tight font-semibold tracking-tight text-text-main">
                    {result ? 'Your trace is ready' : 'Capture your first trace'}
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-text-muted">
                    {result ? <>Open the trace and choose <strong>Correct</strong> to save the expected answer. From the dataset, start a new experiment and run a version.</>
                        : 'The mock model echoes your prompt. See how a single request becomes a test you can replay, without a provider key.'}
                </p>
                <ol className="guide-path mt-7" aria-label="Evaluation workflow">
                    <li className="current"><ListBulletIcon />Trace</li>
                    <li><CircleStackIcon />Dataset</li>
                    <li><BeakerIcon />Experiment</li>
                </ol>
            </div>
            <form onSubmit={(event) => { event.preventDefault(); void runRequest(); }} className="min-w-0 border-t border-border-base bg-panel p-5 sm:p-8 lg:border-l lg:border-t-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-text-muted">POST {API_BASE_URL.startsWith('/') ? API_BASE_URL : ''}/v1/chat/completions</span>
                    <span className="rounded border border-border-base bg-panel px-2 py-1 font-mono text-xs text-text-muted">mock-model-v1</span>
                </div>
                <label htmlFor="mock-request-prompt" className="mt-4 block text-sm font-medium text-text-main">Prompt</label>
                <textarea id="mock-request-prompt" className="mt-2 block min-h-28 w-full resize-y rounded-md border border-border-base bg-app p-3 font-mono text-sm leading-relaxed text-text-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" disabled={running} value={prompt} onChange={(event) => { setPrompt(event.target.value); setResult(undefined); }} required />
                <Button type="submit" variant="primary" className="mt-3" disabled={running || !prompt.trim()}>
                    <PlayIcon className="size-4" aria-hidden="true" />
                    {running ? 'Running request…' : 'Run mock request'}
                </Button>
                {error && <p className="mt-3 text-sm text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
                {result && (
                    <div className="mt-5 border-t border-border-base pt-4">
                        <div role="status">
                            <h3 className="text-sm font-medium text-text-main">Model response</h3>
                            <p className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-text-main">{result.output}</p>
                        </div>
                        {result.traceId ? (
                            <Link to="/logs" search={{ trace_id: result.traceId }} className="mt-3 inline-flex max-w-full flex-wrap items-center gap-2 text-sm font-medium text-primary hover:underline">
                                Open trace <ArrowRightIcon className="size-4" aria-hidden="true" />
                            </Link>
                        ) : <p className="mt-3 text-sm text-text-muted">Open Logs to inspect the request. The response did not include a trace ID.</p>}
                    </div>
                )}
            </form>
        </section>
    );
}
