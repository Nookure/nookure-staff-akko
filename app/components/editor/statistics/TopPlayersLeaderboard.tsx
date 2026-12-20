import * as React from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Search, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { formatPlaytimeSeconds } from '@/lib/player';
import { normalizeTimestampMs } from '@/lib/utils';
import {
    TopPlayersQueryRequest,
    TopPlayersQueryResponse,
    TopPlayersSortBy,
    type TopPlayerEntry,
} from '@/protocol/statistics';

interface TopPlayersLeaderboardProps {
    fromTimestamp?: number;
    toTimestamp?: number;
    refreshKey: number;
    onDataLoaded?: (entries: TopPlayerEntry[]) => void;
}

const PAGE_SIZE = 20;

function RankBadge({ rank }: { rank: number }) {
    if (rank === 1) {
        return (
            <Badge className='w-7 justify-center border-amber-500/40 bg-amber-500/15 font-mono text-xs text-amber-600 dark:text-amber-400'>
                #1
            </Badge>
        );
    }
    if (rank === 2) {
        return (
            <Badge className='w-7 justify-center border-slate-400/40 bg-slate-400/15 font-mono text-xs text-slate-600 dark:text-slate-300'>
                #2
            </Badge>
        );
    }
    if (rank === 3) {
        return (
            <Badge className='w-7 justify-center border-orange-500/40 bg-orange-500/15 font-mono text-xs text-orange-600 dark:text-orange-400'>
                #3
            </Badge>
        );
    }
    return <span className='inline-block w-7 text-center font-mono text-xs text-muted-foreground'>#{rank}</span>;
}

export function TopPlayersLeaderboard({
    fromTimestamp,
    toTimestamp,
    refreshKey,
    onDataLoaded,
}: TopPlayersLeaderboardProps) {
    const { roomId } = useParams();
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();

    const [searchInput, setSearchInput] = React.useState('');
    const [debouncedSearch, setDebouncedSearch] = React.useState('');
    const [sortBy, setSortBy] = React.useState<TopPlayersSortBy>(TopPlayersSortBy.TOP_PLAYERS_PLAYTIME_DESC);
    const [page, setPage] = React.useState(1);

    const [loading, setLoading] = React.useState(false);
    const [players, setPlayers] = React.useState<TopPlayerEntry[]>([]);
    const [totalPages, setTotalPages] = React.useState(0);
    const [totalElements, setTotalElements] = React.useState(0);
    const [totalPlaytime, setTotalPlaytime] = React.useState(0);
    const [nonAfkPlaytime, setNonAfkPlaytime] = React.useState(0);
    const [totalSessions, setTotalSessions] = React.useState(0);

    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    React.useEffect(() => {
        setPage(1);
    }, [fromTimestamp, toTimestamp, sortBy]);

    React.useEffect(() => {
        if (!serverApi || !isAuthenticated) return;
        let cancelled = false;
        setLoading(true);

        const request = TopPlayersQueryRequest.create({
            fromTimestamp,
            toTimestamp,
            searchQuery: debouncedSearch || undefined,
            sortBy,
            page,
            pageSize: PAGE_SIZE,
        });

        serverApi
            .sendRequest(request, TopPlayersQueryRequest, TopPlayersQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setPlayers(res.players);
                setTotalPages(res.pagination?.totalPages ?? 0);
                setTotalElements(res.pagination?.totalElements ?? res.players.length);
                setTotalPlaytime(res.totalPlaytimeSeconds);
                setNonAfkPlaytime(res.nonAfkPlaytimeSeconds);
                setTotalSessions(res.totalSessions);
                onDataLoaded?.(res.players);
            })
            .catch((err) => {
                if (!cancelled) console.error('Failed to query TopPlayersQueryRequest:', err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [
        serverApi,
        isAuthenticated,
        fromTimestamp,
        toTimestamp,
        debouncedSearch,
        sortBy,
        page,
        refreshKey,
        onDataLoaded,
    ]);

    const sortLabels: Record<number, string> = {
        [TopPlayersSortBy.TOP_PLAYERS_PLAYTIME_DESC]: t('statistics.topPlayers.sortPlaytime'),
        [TopPlayersSortBy.TOP_PLAYERS_SESSIONS_DESC]: t('statistics.topPlayers.sortSessions'),
        [TopPlayersSortBy.TOP_PLAYERS_AVG_SESSION_DESC]: t('statistics.topPlayers.sortAvgSession'),
        [TopPlayersSortBy.TOP_PLAYERS_LONGEST_SESSION_DESC]: t('statistics.topPlayers.sortLongestSession'),
        [TopPlayersSortBy.TOP_PLAYERS_LAST_SEEN_DESC]: t('statistics.topPlayers.sortLastSeen'),
        [TopPlayersSortBy.TOP_PLAYERS_NON_AFK_PLAYTIME_DESC]: t('statistics.topPlayers.sortNonAfkPlaytime'),
    };

    const isNonAfkSort = sortBy === TopPlayersSortBy.TOP_PLAYERS_NON_AFK_PLAYTIME_DESC;
    const maxRankingPlaytimeOnPage = React.useMemo(
        () =>
            players.reduce(
                (max, player) =>
                    Math.max(max, isNonAfkSort ? player.nonAfkPlaytimeSeconds : player.totalPlaytimeSeconds),
                0
            ),
        [players, isNonAfkSort]
    );
    const rankingPlaytimeTotal = isNonAfkSort ? nonAfkPlaytime : totalPlaytime;

    return (
        <Card>
            <CardHeader className='flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex flex-col gap-1'>
                    <CardTitle>{t('statistics.topPlayers.tabRanking')}</CardTitle>
                    <CardDescription>
                        {t('statistics.topPlayers.summaryTotal', {
                            players: totalElements,
                            playtime: formatPlaytimeSeconds(totalPlaytime),
                            nonAfkPlaytime: formatPlaytimeSeconds(nonAfkPlaytime),
                            sessions: totalSessions,
                        })}
                    </CardDescription>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                    <div className='relative w-56'>
                        <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground' />
                        <Input
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder={t('statistics.topPlayers.searchPlaceholder')}
                            className='h-8 pl-8 text-xs'
                        />
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <Button type='button' variant='outline' size='xs' className='h-8 gap-1.5 text-xs' />
                            }
                        >
                            <span className='text-muted-foreground'>{t('statistics.topPlayers.sortBy')}:</span>
                            <span>{sortLabels[sortBy]}</span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                            {[
                                TopPlayersSortBy.TOP_PLAYERS_PLAYTIME_DESC,
                                TopPlayersSortBy.TOP_PLAYERS_SESSIONS_DESC,
                                TopPlayersSortBy.TOP_PLAYERS_AVG_SESSION_DESC,
                                TopPlayersSortBy.TOP_PLAYERS_LONGEST_SESSION_DESC,
                                TopPlayersSortBy.TOP_PLAYERS_LAST_SEEN_DESC,
                                TopPlayersSortBy.TOP_PLAYERS_NON_AFK_PLAYTIME_DESC,
                            ].map((opt) => (
                                <DropdownMenuItem key={opt} onClick={() => setSortBy(opt)}>
                                    {sortLabels[opt]}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </CardHeader>

            <CardContent>
                {loading ? (
                    <div className='flex flex-col gap-2'>
                        {Array.from({ length: 8 }).map((_, i) => (
                            <Skeleton key={i} className='h-11 w-full rounded-md' />
                        ))}
                    </div>
                ) : players.length === 0 ? (
                    <Empty className='h-64 border'>
                        <EmptyHeader>
                            <EmptyMedia variant='icon'>
                                <Trophy />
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
                                    <TableHead className='w-14'>{t('statistics.topPlayers.colRank')}</TableHead>
                                    <TableHead>{t('statistics.topPlayers.colPlayer')}</TableHead>
                                    <TableHead className='min-w-44'>
                                        {isNonAfkSort
                                            ? t('statistics.topPlayers.sortNonAfkPlaytime')
                                            : t('statistics.topPlayers.colPlaytime')}
                                    </TableHead>
                                    <TableHead className='text-right'>
                                        {t('statistics.topPlayers.colSessions')}
                                    </TableHead>
                                    <TableHead className='text-right'>
                                        {t('statistics.topPlayers.colAvgSession')}
                                    </TableHead>
                                    <TableHead className='text-right'>
                                        {t('statistics.topPlayers.colLongestSession')}
                                    </TableHead>
                                    <TableHead className='text-right'>
                                        {t('statistics.topPlayers.colLastSeen')}
                                    </TableHead>
                                    <TableHead className='w-10' />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {players.map((entry, idx) => {
                                    const rank = (page - 1) * PAGE_SIZE + idx + 1;
                                    const rankingPlaytime = isNonAfkSort
                                        ? entry.nonAfkPlaytimeSeconds
                                        : entry.totalPlaytimeSeconds;
                                    const sharePct =
                                        rankingPlaytimeTotal > 0 ? (rankingPlaytime / rankingPlaytimeTotal) * 100 : 0;
                                    const barPct =
                                        maxRankingPlaytimeOnPage > 0
                                            ? (rankingPlaytime / maxRankingPlaytimeOnPage) * 100
                                            : 0;
                                    const profileUrl =
                                        roomId && entry.player?.uuid
                                            ? `/editor/${roomId}/players/${entry.player.uuid}`
                                            : undefined;

                                    return (
                                        <TableRow key={entry.player?.uuid || idx}>
                                            <TableCell>
                                                <RankBadge rank={rank} />
                                            </TableCell>
                                            <TableCell>
                                                <PlayerIdentity
                                                    username={entry.player?.username}
                                                    uuid={entry.player?.uuid}
                                                    showStatus
                                                    isOnline={entry.online}
                                                    inspectable
                                                    copyable
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <div className='flex flex-col gap-1'>
                                                    <div className='flex items-center justify-between gap-2 text-xs tabular-nums'>
                                                        <span className='font-semibold'>
                                                            {formatPlaytimeSeconds(rankingPlaytime)}
                                                        </span>
                                                        <span className='text-[11px] text-muted-foreground'>
                                                            {sharePct.toFixed(1)}%
                                                        </span>
                                                    </div>
                                                    {!isNonAfkSort && (
                                                        <div className='text-[10px] text-muted-foreground'>
                                                            {t('statistics.topPlayers.nonAfkPlaytimeValue', {
                                                                playtime: formatPlaytimeSeconds(
                                                                    entry.nonAfkPlaytimeSeconds
                                                                ),
                                                            })}
                                                        </div>
                                                    )}
                                                    <Progress value={barPct} className='h-1.5' />
                                                </div>
                                            </TableCell>
                                            <TableCell className='text-right text-xs font-medium tabular-nums'>
                                                {entry.sessionCount}
                                            </TableCell>
                                            <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                                                {formatPlaytimeSeconds(entry.averageSessionSeconds)}
                                            </TableCell>
                                            <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                                                {formatPlaytimeSeconds(entry.longestSessionSeconds)}
                                            </TableCell>
                                            <TableCell className='text-right'>
                                                <RelativeTime timestamp={normalizeTimestampMs(entry.lastSeen)} />
                                            </TableCell>
                                            <TableCell className='text-right'>
                                                {profileUrl && (
                                                    <Link
                                                        to={profileUrl}
                                                        title={t('statistics.topPlayers.viewProfile')}
                                                        className='inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                                                    >
                                                        <ArrowUpRight className='size-3.5' />
                                                    </Link>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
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
