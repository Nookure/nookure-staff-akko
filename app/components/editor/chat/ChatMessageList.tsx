import { WidgetEmptyState } from '@/components/editor/shared/WidgetEmptyState';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/i18n/i18n';
import { getChatMessageKey, type HelpOpReplyTarget, type SupportedChatType } from '@/lib/chat';
import { normalizeTimestampMs } from '@/lib/utils';
import type { ChatMessageEntry } from '@/protocol/chat';
import { AlertCircle, ArrowDown, ChevronUp, MessageSquareOff } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChatMessageItem } from './ChatMessageItem';

interface ChatMessageListProps {
    channel: SupportedChatType;
    messages: ChatMessageEntry[];
    loading: boolean;
    loadingOlder: boolean;
    hasMoreOlder: boolean;
    hasError: boolean;
    filtersActive: boolean;
    canReplyHelpOp: boolean;
    onLoadOlder: () => void;
    onRetry: () => void;
    onReplyHelpOp: (target: HelpOpReplyTarget) => void;
}

const BOTTOM_THRESHOLD_PX = 80;

function formatDayKey(timestampMs: number): string {
    const date = new Date(timestampMs);
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatDayLabel(timestampMs: number, locale: string, todayLabel: string, yesterdayLabel: string): string {
    const now = new Date();
    const target = new Date(timestampMs);
    const todayKey = formatDayKey(now.getTime());
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const targetKey = formatDayKey(target.getTime());
    if (targetKey === todayKey) return todayLabel;
    if (targetKey === formatDayKey(yesterday.getTime())) return yesterdayLabel;

    return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
        dateStyle: 'medium',
    }).format(target);
}

export function ChatMessageList({
    channel,
    messages,
    loading,
    loadingOlder,
    hasMoreOlder,
    hasError,
    filtersActive,
    canReplyHelpOp,
    onLoadOlder,
    onRetry,
    onReplyHelpOp,
}: ChatMessageListProps) {
    const { t, locale } = useTranslation();
    const containerRef = useRef<HTMLDivElement>(null);
    const listContentRef = useRef<HTMLDivElement>(null);
    const isNearBottomRef = useRef(true);
    const shouldStickToBottomRef = useRef(true);
    const prevChannelRef = useRef<SupportedChatType>(channel);
    const prevCountRef = useRef<number>(0);
    const prevLastKeyRef = useRef<string | null>(null);
    const prependSnapshotRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);

    const [isNearBottom, setIsNearBottom] = useState(true);
    const [unseenCount, setUnseenCount] = useState(0);

    const scrollToBottom = (behavior: ScrollBehavior = 'auto') => {
        const el = containerRef.current;
        if (!el) return;
        isNearBottomRef.current = true;
        shouldStickToBottomRef.current = true;
        el.scrollTo({ top: el.scrollHeight, behavior });
        setIsNearBottom(true);
        setUnseenCount(0);
    };

    const handleScroll = () => {
        if (prependSnapshotRef.current) return;
        const el = containerRef.current;
        if (!el) return;
        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        const near = distanceFromBottom <= BOTTOM_THRESHOLD_PX;
        isNearBottomRef.current = near;
        shouldStickToBottomRef.current = near;
        setIsNearBottom(near);
        if (near) {
            setUnseenCount(0);
        }
    };

    useLayoutEffect(() => {
        if (prevChannelRef.current !== channel) {
            prevChannelRef.current = channel;
            prevCountRef.current = 0;
            prevLastKeyRef.current = null;
            prependSnapshotRef.current = null;
            isNearBottomRef.current = true;
            shouldStickToBottomRef.current = true;
            setIsNearBottom(true);
            setUnseenCount(0);
        }
    }, [channel]);

    useLayoutEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const lastMessage = messages[messages.length - 1];
        const lastKey = lastMessage ? getChatMessageKey(lastMessage, messages.length - 1) : null;

        if (prependSnapshotRef.current && !loadingOlder) {
            const snapshot = prependSnapshotRef.current;
            prependSnapshotRef.current = null;
            const delta = el.scrollHeight - snapshot.scrollHeight;
            el.scrollTop = snapshot.scrollTop + Math.max(0, delta);
            prevCountRef.current = messages.length;
            prevLastKeyRef.current = lastKey;
            return;
        }

        const addedCount = Math.max(0, messages.length - prevCountRef.current);
        const latestChanged = lastKey !== null && lastKey !== prevLastKeyRef.current;

        if (shouldStickToBottomRef.current && messages.length > 0) {
            el.scrollTop = el.scrollHeight;
            isNearBottomRef.current = true;
            setIsNearBottom(true);
            setUnseenCount(0);
        } else if (latestChanged && addedCount > 0) {
            setUnseenCount((prev) => prev + addedCount);
        }

        prevCountRef.current = messages.length;
        prevLastKeyRef.current = lastKey;
    }, [channel, messages, loading, loadingOlder]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el || messages.length === 0) return;
        if (shouldStickToBottomRef.current && !prependSnapshotRef.current) {
            el.scrollTop = el.scrollHeight;
        }
    }, [channel, messages, loading, loadingOlder]);

    useEffect(() => {
        const el = containerRef.current;
        const contentEl = listContentRef.current;
        if (!el || !contentEl || messages.length === 0 || typeof ResizeObserver === 'undefined') {
            return;
        }

        const observer = new ResizeObserver(() => {
            if (shouldStickToBottomRef.current && !prependSnapshotRef.current) {
                el.scrollTop = el.scrollHeight;
            }
        });
        observer.observe(contentEl);

        return () => {
            observer.disconnect();
        };
    }, [channel, messages.length]);

    const handleTriggerLoadOlder = () => {
        const el = containerRef.current;
        shouldStickToBottomRef.current = false;
        isNearBottomRef.current = false;
        if (el) {
            prependSnapshotRef.current = {
                scrollHeight: el.scrollHeight,
                scrollTop: el.scrollTop,
            };
        }
        onLoadOlder();
    };

    if (loading && messages.length === 0) {
        return (
            <div className='flex flex-1 flex-col gap-3 overflow-hidden p-4'>
                {Array.from({ length: 7 }).map((_, idx) => (
                    <div key={idx} className='flex items-start gap-3'>
                        <Skeleton className='size-8 shrink-0 rounded-md' />
                        <div className='flex flex-1 flex-col gap-1.5'>
                            <Skeleton className='h-3.5 w-48' />
                            <Skeleton className='h-4 w-4/5' />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (hasError && messages.length === 0) {
        return (
            <div className='flex flex-1 items-center justify-center p-6'>
                <Alert variant='destructive' className='max-w-md'>
                    <AlertCircle className='size-4' />
                    <AlertDescription className='flex items-center justify-between gap-3'>
                        <span>{t('chat.loadError')}</span>
                        <Button type='button' size='xs' variant='outline' onClick={onRetry}>
                            {t('chat.retry')}
                        </Button>
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    if (messages.length === 0) {
        return (
            <div className='flex flex-1 items-center justify-center p-6'>
                <WidgetEmptyState
                    icon={<MessageSquareOff className='size-5' />}
                    title={filtersActive ? t('chat.emptyFilteredTitle') : t('chat.emptyTitle')}
                    description={filtersActive ? t('chat.emptyFilteredDesc') : t('chat.emptyDesc')}
                />
            </div>
        );
    }

    let previousDayKey: string | null = null;

    return (
        <div className='relative flex min-h-0 flex-1 flex-col overflow-hidden'>
            <div ref={containerRef} onScroll={handleScroll} className='min-h-0 flex-1 overflow-y-auto px-3 py-3'>
                {hasMoreOlder && (
                    <div className='mb-3 flex justify-center'>
                        <Button
                            type='button'
                            size='xs'
                            variant='outline'
                            disabled={loadingOlder}
                            onClick={handleTriggerLoadOlder}
                            className='h-7 gap-1.5 rounded-full px-3 text-xs'
                        >
                            {loadingOlder ? <Spinner className='size-3' /> : <ChevronUp className='size-3.5' />}
                            <span>{loadingOlder ? t('chat.loadingOlder') : t('chat.loadOlder')}</span>
                        </Button>
                    </div>
                )}

                {hasError && (
                    <Alert variant='destructive' className='mb-3'>
                        <AlertCircle className='size-4' />
                        <AlertDescription className='flex items-center justify-between gap-2 text-xs'>
                            <span>{t('chat.loadError')}</span>
                            <Button type='button' size='xs' variant='outline' onClick={onRetry}>
                                {t('chat.retry')}
                            </Button>
                        </AlertDescription>
                    </Alert>
                )}

                <div ref={listContentRef} className='flex flex-col gap-1'>
                    {messages.map((entry, index) => {
                        const tsMs = normalizeTimestampMs(entry.createdAt);
                        const dayKey = tsMs > 0 ? formatDayKey(tsMs) : null;
                        const showDayDivider = dayKey !== null && dayKey !== previousDayKey;
                        if (dayKey !== null) {
                            previousDayKey = dayKey;
                        }

                        return (
                            <Fragment key={getChatMessageKey(entry, index)}>
                                {showDayDivider && (
                                    <div className='my-2 flex items-center gap-3 px-2'>
                                        <div className='h-px flex-1 bg-border/60' />
                                        <span className='text-[10px] font-medium tracking-wide text-muted-foreground uppercase'>
                                            {formatDayLabel(tsMs, locale, t('chat.today'), t('chat.yesterday'))}
                                        </span>
                                        <div className='h-px flex-1 bg-border/60' />
                                    </div>
                                )}
                                <ChatMessageItem
                                    entry={entry}
                                    canReplyHelpOp={canReplyHelpOp}
                                    onReplyHelpOp={onReplyHelpOp}
                                />
                            </Fragment>
                        );
                    })}
                </div>
            </div>

            {!isNearBottom && (
                <div className='pointer-events-none absolute right-4 bottom-3 flex justify-end'>
                    <Button
                        type='button'
                        size='xs'
                        variant='secondary'
                        onClick={() => scrollToBottom('smooth')}
                        className='pointer-events-auto h-7 gap-1.5 rounded-full border border-border/80 shadow-md'
                    >
                        <ArrowDown className='size-3.5' />
                        <span>{t('chat.jumpToLatest')}</span>
                        {unseenCount > 0 && (
                            <span className='py-0.2 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground tabular-nums'>
                                {t('chat.newMessagesCount', { count: unseenCount })}
                            </span>
                        )}
                    </Button>
                </div>
            )}
        </div>
    );
}
