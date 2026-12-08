import * as React from 'react';
import {
    useTable,
    type ColumnDef,
    type ColumnFiltersState,
    type ColumnVisibilityState,
    type PaginationState,
    type RowData,
    type RowSelectionState,
    type SortingState,
} from '@tanstack/react-table';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTranslation } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { features, type DataTableFeatures } from './data-table-features';
import { DataTablePagination } from './data-table-pagination';
import { DataTableViewOptions } from './data-table-view-options';

interface DataTableProps<TData extends RowData> {
    columns: ColumnDef<DataTableFeatures, TData>[];
    data: TData[];
    ariaLabel?: string;
    searchColumn?: string;
    searchPlaceholder?: string;
    pageSize?: number;
    compactPagination?: boolean;
    showViewOptions?: boolean;
    showPagination?: boolean;
    toolbarLeft?: React.ReactNode;
    toolbarRight?: React.ReactNode;
    emptyState?: React.ReactNode;
    onRowClick?: (row: TData) => void;
    initialColumnVisibility?: ColumnVisibilityState;
    className?: string;
}

export function DataTable<TData extends RowData>({
    columns,
    data,
    ariaLabel,
    searchColumn,
    searchPlaceholder,
    pageSize = 6,
    compactPagination = true,
    showViewOptions = true,
    showPagination = true,
    toolbarLeft,
    toolbarRight,
    emptyState,
    onRowClick,
    initialColumnVisibility = {},
    className,
}: DataTableProps<TData>) {
    const { t } = useTranslation();
    const [sorting, setSorting] = React.useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = React.useState<ColumnVisibilityState>(initialColumnVisibility);
    const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
    const [pagination, setPagination] = React.useState<PaginationState>({
        pageIndex: 0,
        pageSize,
    });

    React.useEffect(() => {
        setPagination((prev) =>
            prev.pageSize === pageSize ? prev : { ...prev, pageIndex: 0, pageSize }
        );
    }, [pageSize]);

    const table = useTable({
        features,
        data,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        onPaginationChange: setPagination,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            pagination,
        },
    });

    const hasToolbar = Boolean(searchColumn || toolbarLeft || toolbarRight || showViewOptions);

    return (
        <div className={cn('flex w-full flex-col', className)}>
            {hasToolbar && (
                <div className='flex flex-wrap items-center justify-between gap-2 pb-3'>
                    <div className='flex flex-1 flex-wrap items-center gap-2'>
                        {searchColumn && (
                            <div className='relative w-full max-w-xs min-w-40'>
                                <Search
                                    className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground'
                                    aria-hidden='true'
                                />
                                <Input
                                    placeholder={searchPlaceholder ?? ''}
                                    value={(table.getColumn(searchColumn)?.getFilterValue() as string) ?? ''}
                                    onChange={(event) =>
                                        table.getColumn(searchColumn)?.setFilterValue(event.target.value)
                                    }
                                    className='h-8 pl-8 text-xs'
                                />
                            </div>
                        )}
                        {toolbarLeft}
                    </div>
                    <div className='flex items-center gap-2'>
                        {toolbarRight}
                        {showViewOptions && <DataTableViewOptions table={table} />}
                    </div>
                </div>
            )}

            <div
                tabIndex={0}
                role='region'
                aria-label={ariaLabel}
                className='overflow-x-auto rounded-lg border bg-card/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
            >
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className='hover:bg-transparent'>
                                {headerGroup.headers.map((header) => {
                                    const sorted = header.column.getIsSorted();
                                    return (
                                        <TableHead
                                            key={header.id}
                                            scope='col'
                                            aria-sort={
                                                sorted === 'asc'
                                                    ? 'ascending'
                                                    : sorted === 'desc'
                                                      ? 'descending'
                                                      : undefined
                                            }
                                            className='text-xs font-medium text-muted-foreground'
                                        >
                                            {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && 'selected'}
                                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                                    className={cn(onRowClick && 'cursor-pointer')}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id} className='py-2.5 text-xs'>
                                            <table.FlexRender cell={cell} />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow className='hover:bg-transparent'>
                                <TableCell colSpan={columns.length} className='h-28 text-center'>
                                    {emptyState ?? (
                                        <span className='text-xs text-muted-foreground'>
                                            {t('dashboard.table.noResults')}
                                        </span>
                                    )}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {showPagination && table.getFilteredRowModel().rows.length > 0 && (
                <DataTablePagination table={table} compact={compactPagination} />
            )}
        </div>
    );
}
