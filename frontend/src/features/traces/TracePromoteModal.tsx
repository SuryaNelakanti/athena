import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';
import { Button, Input, Modal, Select, Textarea } from '../../components/ui';
import type { Dataset } from '../../types';

export type TraceReviewAction = 'good' | 'correct' | 'bad';

interface TracePromoteModalProps {
    open: boolean;
    actionType: TraceReviewAction;
    actionError: string | null;
    actionSuccess: string | null;
    datasetsError: string | null;
    datasets: Dataset[];
    datasetsLoading: boolean;
    datasetName: string;
    onDatasetNameChange: (name: string) => void;
    selectedDatasetId: string | null;
    correctedOutput: string;
    currentOutput: string;
    isPromoting: boolean;
    onSelectDataset: (datasetId: string) => void;
    onCorrectedOutputChange: (output: string) => void;
    onClose: () => void;
    onPromote: () => void | Promise<void>;
}

export function TracePromoteModal({
    open,
    actionType,
    actionError,
    actionSuccess,
    datasetsError,
    datasets,
    datasetsLoading,
    datasetName,
    onDatasetNameChange,
    selectedDatasetId,
    correctedOutput,
    currentOutput,
    isPromoting,
    onSelectDataset,
    onCorrectedOutputChange,
    onClose,
    onPromote,
}: TracePromoteModalProps) {
    const datasetSelectId = useId();
    const outputId = useId();
    const canCreate = !datasetsLoading && !datasetsError && datasets.length === 0;
    if (!open) return null;

    return (
        <Modal
            open={open}
            onClose={() => { if (!isPromoting) onClose(); }}
            title={actionType === 'good' ? 'Add as Good Example' : actionType === 'correct' ? 'Correct & Add' : 'Mark as Bad Example'}
            description={actionType === 'good'
                ? 'Save the trace output as a gold example.'
                : actionType === 'correct'
                ? 'Edit the expected output before adding it to the dataset.'
                : 'Save this trace as an example of behavior to avoid.'}
        >
            <div className="space-y-4">
                {actionError && (
                    <div role="alert" className="text-xs text-rose-500 font-bold bg-rose-500/10 rounded-md p-3">{actionError}</div>
                )}
                {actionSuccess && (
                    <div role="status" className="text-xs text-emerald-500 font-bold bg-emerald-500/10 rounded-md p-3 flex items-center gap-2">
                        <CheckCircleIcon className="w-4 h-4" /> {actionSuccess}
                        {selectedDatasetId && (
                            <Link
                                to="/datasets/$datasetId"
                                params={{ datasetId: selectedDatasetId }}
                                className="ml-auto underline"
                            >
                                View Dataset
                            </Link>
                        )}
                    </div>
                )}

                <div>
                    <label htmlFor={datasetSelectId} className="block text-[11px] font-medium text-text-muted mb-2">{canCreate ? 'New dataset name' : 'Select Dataset'}</label>
                    {datasetsError && (
                        <div role="alert" className="mb-3 rounded-md bg-rose-500/10 p-3 text-xs font-medium text-rose-500">
                            {datasetsError}
                        </div>
                    )}
                    {canCreate ? (
                        <Input id={datasetSelectId} value={datasetName} onChange={(event) => onDatasetNameChange(event.target.value)} disabled={isPromoting} placeholder="e.g. Refund examples" />
                    ) : (
                        <Select id={datasetSelectId} value={selectedDatasetId || ''} onChange={(event) => onSelectDataset(event.target.value)} disabled={isPromoting || !!actionSuccess || datasetsLoading || !!datasetsError}>
                            <option value="">{datasetsLoading ? 'Loading datasets…' : 'Choose a dataset…'}</option>
                            {datasets.map((dataset) => (
                                <option key={dataset.id} value={dataset.id}>{dataset.name}</option>
                            ))}
                        </Select>
                    )}
                </div>

                <div>
                    <label className="block text-[11px] font-medium text-text-muted mb-2">Current Output</label>
                    <div className="bg-app border border-border-base rounded-md p-3 text-xs text-text-main max-h-24 overflow-y-auto">
                        {currentOutput || '(No output)'}
                    </div>
                </div>

                {actionType === 'correct' && (
                    <div>
                        <label htmlFor={outputId} className="block text-[11px] font-medium text-text-main mb-2">
                            Corrected Expected Output
                        </label>
                        <Textarea
                            id={outputId}
                            value={correctedOutput}
                            onChange={(event) => onCorrectedOutputChange(event.target.value)}
                            className="bg-emerald-500/5 border-emerald-500/30 focus:ring-emerald-500/20 h-32 resize-none"
                            placeholder="Enter the correct expected output..."
                        />
                    </div>
                )}

                <div className="flex gap-4 pt-2">
                    <Button variant="secondary" className="flex-1" onClick={onClose} disabled={isPromoting}>
                        {actionSuccess ? 'Done' : 'Cancel'}
                    </Button>
                    <Button
                        onClick={onPromote}
                        disabled={isPromoting || !!actionSuccess || (!selectedDatasetId && !(canCreate && datasetName.trim()))}
                        variant={actionType === 'good' ? 'success' : actionType === 'correct' ? 'secondary' : 'danger'}
                        className="flex-1"
                    >
                        {isPromoting ? 'Adding…' : canCreate ? 'Create & Add' :
                            actionType === 'good' ? 'Add as Gold' :
                                actionType === 'correct' ? 'Add Corrected' :
                                    'Add as Anti-Pattern'
                        }
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
