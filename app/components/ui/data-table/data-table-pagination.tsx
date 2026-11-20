import type { RowData, Table } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n/i18n';
import type { DataTableFeatures } from './data-table-features';

interface DataTablePaginationProps<TData extends RowData> {
    table: Table<DataTableFeatures, TData>;
    compact?: boolean;
}

export function DataTablePagination<TData extends RowData>({
    table,
    compact = false,
}: DataTablePaginationProps<TData>) {
    const { t } = useTranslation();

    const pageIndex = table.store.state.pagination?.pageIndex ?? 0;
    const pageCount = Math.max(1, table.getPageCount());
    const filteredRows = table.getFilteredRowModel().rows.length;
    const selectedRows = table.getFilteredSelectedRowModel().rows.length;

    return (
        <div className='flex flex-wrap items-center justify-between gap-2 pt-3'>
            <div className='text-xs text-muted-foreground'>
                {selectedRows > 0
                    ? t('dashboard.table.rowsOf', { selected: selectedRows, total: filteredRows })
                    : t('dashboard.table.pageOf', { page: pageIndex + 1, total: pageCount })}
            </div>
            <div className='flex items-center gap-1.5'>
                {!compact && (
                    <Button
                        type='button'
                        variant='outline'
                        size='icon-xs'
                        onClick={() => table.setPageIndex(0)}
                        disabled={!table.getCanPreviousPage()}
                        aria-label={t('dashboard.table.previous')}
                    >
                        <ChevronsLeft />
                    </Button>
                )}
                <Button
                    type='button'
                    variant='outline'
                    size={compact ? 'xs' : 'icon-xs'}
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    aria-label={t('dashboard.table.previous')}
                >
                    <ChevronLeft />
                    {compact && <span className='hidden sm:inline'>{t('dashboard.table.previous')}</span>}
                </Button>
                <span className='px-1.5 text-xs text-muted-foreground tabular-nums'>
                    {pageIndex + 1} / {pageCount}
                </span>
                <Button
                    type='button'
                    variant='outline'
                    size={compact ? 'xs' : 'icon-xs'}
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    aria-label={t('dashboard.table.next')}
                >
                    {compact && <span className='hidden sm:inline'>{t('dashboard.table.next')}</span>}
                    <ChevronRight />
                </Button>
                {!compact && (
                    <Button
                        type='button'
                        variant='outline'
                        size='icon-xs'
                        onClick={() => table.setPageIndex(pageCount - 1)}
                        disabled={!table.getCanNextPage()}
                        aria-label={t('dashboard.table.next')}
                    >
                        <ChevronsRight />
                    </Button>
                )}
            </div>
        </div>
    );
}
