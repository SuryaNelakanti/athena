import React from 'react';
import { cx } from '../components/ui';

interface PageHeaderProps {
    title: string;
    subtitle?: React.ReactNode;
    badge?: React.ReactNode;
    actions?: React.ReactNode;
    breadcrumbs?: React.ReactNode;
    className?: string;
    children?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
    title,
    subtitle,
    badge,
    actions,
    breadcrumbs,
    className,
    children,
}) => {
    return (
        <div className={cx('page-heading flex flex-col gap-3 border-b border-border-hairline px-6 py-5 pb-4 bg-panel', className)}>
            {breadcrumbs && (
                <div className="text-xs text-text-muted mb-1 flex items-center gap-2">
                    {breadcrumbs}
                </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 min-w-[min(210px,100%)]">
                    <div className="flex items-center gap-3">
                        <h1 className="text-[23px] font-sans font-semibold text-text-main tracking-tight truncate leading-tight">
                            {title}
                        </h1>
                        {badge && (
                            <div className="flex-shrink-0">
                                {badge}
                            </div>
                        )}
                    </div>
                    {subtitle && (
                        <div className="text-sm text-text-muted mt-1.5 font-normal leading-relaxed max-w-3xl">
                            {subtitle}
                        </div>
                    )}
                </div>
                {actions && (
                    <div className="flex items-center gap-2 flex-wrap">
                        {actions}
                    </div>
                )}
            </div>
            {children && (
                <div className="pt-1">
                    {children}
                </div>
            )}
        </div>
    );
};
