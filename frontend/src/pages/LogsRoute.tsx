import React, { useEffect, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import type { Trace } from '../types';
import { api } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { Button } from '../components/ui';
import LogTable from './LogTable';
import TraceDetail from './TraceDetail';

const LogsRoute: React.FC = () => {
  const search = useSearch({ from: '/logs' });
  const navigate = useNavigate({ from: '/logs' });
  const traceId = search.trace_id;
  const logId = search.log_id;
  const [selectedTrace, setSelectedTrace] = useState<Trace | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [traceError, setTraceError] = useState<{ id: string; message: string } | null>(null);

  useEffect(() => {
    if (!traceId) {
      setSelectedTrace(null);
      setTraceError(null);
      return;
    }

    let canceled = false;
    setTraceError(null);
    setSelectedTrace(null);
    api.getTrace(traceId)
      .then((trace) => {
        if (!canceled) setSelectedTrace(trace);
      })
      .catch((cause: unknown) => {
        if (!canceled) {
          setSelectedTrace(null);
          setTraceError({ id: traceId, message: getErrorMessage(cause, 'Failed to load trace.') });
        }
      });

    return () => {
      canceled = true;
    };
  }, [traceId, loadAttempt]);

  const setParam = (key: 'trace_id' | 'log_id', value: string | null) => {
    navigate({
      search: (previous) => ({ ...previous, [key]: value || undefined }),
    });
  };

  const showDetail = Boolean(traceId);
  const visibleTrace = selectedTrace?.id === traceId ? selectedTrace : null;
  const visibleError = traceError?.id === traceId ? traceError : null;

  return (
    <div className="flex h-full">
      <div className={`${showDetail ? 'w-1/2 hidden md:block' : 'w-full'} border-r border-border-base transition-all`}>
        <LogTable
          onSelectLog={(log) => setParam('log_id', log.id)}
          onOpenTrace={(nextTraceId) => setParam('trace_id', nextTraceId)}
          selectedLogId={logId}
        />
      </div>
      {showDetail && (
        <div className="w-full md:w-1/2 absolute md:static inset-0 z-20 md:z-auto bg-panel animate-slide-in-right">
          {!visibleError && !visibleTrace ? (
            <div role="status" className="flex items-center justify-center h-full text-text-muted">
              Loading trace...
            </div>
          ) : visibleTrace ? (
            <TraceDetail
              key={visibleTrace.id}
              trace={visibleTrace}
              onClose={() => setParam('trace_id', null)}
              onOpenTrace={(nextTraceId) => setParam('trace_id', nextTraceId)}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-sm text-text-muted">
              <p role="alert">{visibleError?.message}</p>
              <div className="flex gap-2">
                <Button onClick={() => { setTraceError(null); setLoadAttempt((attempt) => attempt + 1); }}>Retry</Button>
                <Button variant="ghost" onClick={() => setParam('trace_id', null)}>Back to Logs</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LogsRoute;
