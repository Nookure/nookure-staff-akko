import * as React from 'react';
import { ChevronLeft, ChevronRight, Clock, Search } from 'lucide-react';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { formatPlaytimeSeconds, isUuid } from '@/lib/player';
import { normalizeTimestampMs } from '@/lib/utils';
import { PlayerSessionQueryRequest, PlayerSessionQueryResponse, type PlayerSessionEntry } from '@/protocol/statistics';
import { useSettings } from '@/store/settings-store';

interface SessionsExplorerProps {
    fromTimestamp?: number;
    toTimestamp?: number;
    refreshKey: number;
    onDataLoaded?: (sessions: PlayerSessionEntry[]) => void;
}

const PAGE_SIZE = 20;

export function SessionsExplorer({ fromTimestamp, toTimestamp, refreshKey, onDataLoaded }: SessionsExplorerProps) {
    const { t, locale } = useTranslation();
    const { hour12 } = useSettings();
    const { serverApi, isAuthenticated } = useDaiana();

    const [searchInput, setSearchInput] = React.useState('');
    const [debouncedSearch, setDebouncedSearch] = React.useState('');
    const [page, setPage] = React.useState(1);

    const [loading, setLoading] = React.useState(false);
    const [sessions, setSessions] = React.useState<PlayerSessionEntry[]>([]);
    const [totalPages, setTotalPages] = React.useState(0);
    const [totalElements, setTotalElements] = React.useState(0);
    const [totalPlaytime, setTotalPlaytime] = React.useState(0);
    const [nonAfkPlaytime, setNonAfkPlaytime] = React.useState(0);
    const [avgDuration, setAvgDuration] = React.useState(0);

    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    React.useEffect(() => {
        setPage(1);
    }, [fromTimestamp, toTimestamp]);

    React.useEffect(() => {
        if (!serverApi || !isAuthenticated) return;
        let cancelled = false;
        setLoading(true);

        const request = PlayerSessionQueryRequest.create({
            playerUuid: debouncedSearch && isUuid(debouncedSearch) ? debouncedSearch : undefined,
            playerName: debouncedSearch && !isUuid(debouncedSearch) ? debouncedSearch : undefined,
            fromTimestamp,
            toTimestamp,
            page,
            pageSize: PAGE_SIZE,
        });

        serverApi
            .sendRequest(request, PlayerSessionQueryRequest, PlayerSessionQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setSessions(res.sessions);
                setTotalPages(res.pagination?.totalPages ?? 0);
                setTotalElements(res.pagination?.totalElements ?? res.sessions.length);
                setTotalPlaytime(res.totalPlaytimeSeconds);
                setNonAfkPlaytime(res.nonAfkPlaytimeSeconds);
                setAvgDuration(res.averageDurationSeconds);
                onDataLoaded?.(res.sessions);
            })
            .catch((err) => {
                if (!cancelled) console.error('Failed to query PlayerSessionQueryRequest:', err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [serverApi, isAuthenticated, fromTimestamp, toTimestamp, debouncedSearch, page, refreshKey, onDataLoaded]);

    const formatDateTime = React.useCallback(
        (ts: number) => {
            const ms = normalizeTimestampMs(ts);
            if (!ms) return '—';
            return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
                dateStyle: 'medium',
                timeStyle: 'short',
                hour12,
            }).format(new Date(ms));
        },
        [locale, hour12]
    );

    return (
        <Card>
            <CardHeader className='flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex flex-col gap-1'>
                    <CardTitle>{t('statistics.topPlayers.sessionsTitle')}</CardTitle>
                    <CardDescription>
                        {t('statistics.topPlayers.sessionsSummary', {
                            playtime: formatPlaytimeSeconds(totalPlaytime),
                            nonAfkPlaytime: formatPlaytimeSeconds(nonAfkPlaytime),
                            avg: formatPlaytimeSeconds(avgDuration),
                        })}
                    </CardDescription>
                </div>

                <div className='relative w-60'>
                    <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground' />
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder={t('statistics.topPlayers.searchPlaceholder')}
                        className='h-8 pl-8 text-xs'
                    />
                </div>
            </CardHeader>

            <CardContent>
                {loading ? (
                    <div className='flex flex-col gap-2'>
                        {Array.from({ length: 8 }).map((_, i) => (
                            <Skeleton key={i} className='h-10 w-full rounded-md' />
                        ))}
                    </div>
                ) : sessions.length === 0 ? (
                    <Empty className='h-64 border'>
                        <EmptyHeader>
                            <EmptyMedia variant='icon'>
                                <Clock />
                            </EmptyMedia>
                            <EmptyTitle>{t('statistics.topPlayers.noDataTitle')}</EmptyTitle>
                            <EmptyDescription>{t('statistics.topPlayers.noDataDesc')}</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <div className='overflow-x-auto rounded-lg border'>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('statistics.topPlayers.colPlayer')}</TableHead>
                                    <TableHead>{t('statistics.topPlayers.sessionsColStart')}</TableHead>
                                    <TableHead>{t('statistics.topPlayers.sessionsColEnd')}</TableHead>
                                    <TableHead className='text-right'>
                                        {t('statistics.topPlayers.sessionsColDuration')}
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sessions.map((session) => (
                                    <TableRow key={session.id}>
                                        <TableCell>
                                            <PlayerIdentity
                                                username={session.player?.username}
                                                uuid={session.player?.uuid}
                                                inspectable
                                                copyable
                                            />
                                        </TableCell>
                                        <TableCell className='text-xs text-muted-foreground tabular-nums'>
                                            {formatDateTime(session.startedAt)}
                                        </TableCell>
                                        <TableCell className='text-xs text-muted-foreground tabular-nums'>
                                            {formatDateTime(session.endedAt)}
                                        </TableCell>
                                        <TableCell className='text-right'>
                                            <div className='flex items-center justify-end gap-1.5'>
                                                <Badge variant='outline' className='text-[10px]'>
                                                    {t('statistics.topPlayers.nonAfkPlaytimeValue', {
                                                        playtime: formatPlaytimeSeconds(session.nonAfkDurationSeconds),
                                                    })}
                                                </Badge>
                                                <Badge variant='secondary' className='font-mono text-xs tabular-nums'>
                                                    {formatPlaytimeSeconds(session.durationSeconds)}
                                                </Badge>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>

            {totalPages > 1 && (
                <CardFooter className='flex items-center justify-between border-t py-3 text-xs text-muted-foreground'>
                    <span>
                        {page} / {totalPages} ({totalElements})
                    </span>
                    <div className='flex items-center gap-1'>
                        <Button
                            type='button'
                            variant='outline'
                            size='icon-xs'
                            disabled={page <= 1 || loading}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                            <ChevronLeft className='size-3.5' />
                        </Button>
                        <Button
                            type='button'
                            variant='outline'
                            size='icon-xs'
                            disabled={page >= totalPages || loading}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        >
                            <ChevronRight className='size-3.5' />
                        </Button>
                    </div>
                </CardFooter>
            )}
        </Card>
    );
}
