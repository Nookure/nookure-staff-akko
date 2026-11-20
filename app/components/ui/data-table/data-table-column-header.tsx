import type { Column, RowData } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import type { DataTableFeatures } from './data-table-features';

interface DataTableColumnHeaderProps<TData extends RowData, TValue> {
    column: Column<DataTableFeatures, TData, TValue>;
    title: string;
    className?: string;
}

export function DataTableColumnHeader<TData extends RowData, TValue>({
    column,
    title,
    className,
}: DataTableColumnHeaderProps<TData, TValue>) {
    const { t } = useTranslation();

    if (!column.getCanSort()) {
        return <div className={cn('text-xs font-medium', className)}>{title}</div>;
    }

    const sorted = column.getIsSorted();

    return (
        <div className={cn('flex items-center gap-1', className)}>
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <Button
                            type='button'
                            variant='ghost'
                            size='xs'
                            className='-ml-2 h-7 text-xs font-medium data-[popup-open]:bg-accent'
                        />
                    }
                >
                    <span>{title}</span>
                    {sorted === 'desc' ? (
                        <ArrowDown className='size-3.5 text-muted-foreground' aria-hidden='true' />
                    ) : sorted === 'asc' ? (
                        <ArrowUp className='size-3.5 text-muted-foreground' aria-hidden='true' />
                    ) : (
                        <ArrowUpDown className='size-3.5 text-muted-foreground/70' aria-hidden='true' />
                    )}
                </DropdownMenuTrigger>
                <DropdownMenuContent align='start' className='w-40'>
                    <DropdownMenuGroup>
                        <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
                            <ArrowUp className='size-3.5 text-muted-foreground' aria-hidden='true' />
                            {t('dashboard.table.sortAsc')}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
                            <ArrowDown className='size-3.5 text-muted-foreground' aria-hidden='true' />
                            {t('dashboard.table.sortDesc')}
                        </DropdownMenuItem>
                    </DropdownMenuGroup>
                    {column.getCanHide() && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
                                <EyeOff className='size-3.5 text-muted-foreground' aria-hidden='true' />
                                {t('dashboard.table.hideColumn')}
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
