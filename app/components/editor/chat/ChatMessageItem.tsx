import { MiniMessageText } from '@/components/editor/shared/MiniMessageText';
import { Button } from '@/components/ui/button';
import { PlayerAvatar } from '@/components/user/PlayerAvatar';
import { useTranslation } from '@/i18n/i18n';
import { chatMiniMessage, type HelpOpReplyTarget } from '@/lib/chat';
import { cn, formatActionFullDate, formatActionTimestamp } from '@/lib/utils';
import { ChatType, type ChatMessageEntry } from '@/protocol/chat';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { ArrowRight, Globe, Reply, Server, Snowflake, Terminal } from 'lucide-react';
import { ChatMetaBadge } from './ChatMetaBadge';

interface ChatMessageItemProps {
    entry: ChatMessageEntry;
    canReplyHelpOp: boolean;
    onReplyHelpOp?: (target: HelpOpReplyTarget) => void;
}

export function ChatMessageItem({ entry, canReplyHelpOp, onReplyHelpOp }: ChatMessageItemProps) {
    const { t } = useTranslation();
    const inspectPlayer = useGlobalModalsStore((state) => state.inspectPlayer);

    const senderUuid = entry.sender?.uuid?.trim() || undefined;
    const senderUsername = entry.sender?.username?.trim() || entry.senderName?.trim() || t('chat.consoleSender');
    const hasSenderPlayer = Boolean(senderUuid);

    const targetUuid = entry.target?.uuid?.trim() || undefined;
    const targetUsername = entry.target?.username?.trim() || undefined;
    const hasTarget = Boolean(entry.target && (targetUsername || targetUuid));

    const isHelpOp = entry.chatType === ChatType.CHAT_HELPOP;
    const isHelpOpRequest = isHelpOp && !hasTarget;
    const isHelpOpReply = isHelpOp && hasTarget;
    const isFreeze = entry.chatType === ChatType.CHAT_FREEZE;

    const handleInspectSender = () => {
        if (!senderUuid) return;
        inspectPlayer({ uuid: senderUuid, username: senderUsername });
    };

    const handleInspectTarget = () => {
        if (!hasTarget) return;
        inspectPlayer({ uuid: targetUuid, username: targetUsername });
    };

    const displayText = entry.formattedMessage || entry.message;

    return (
        <div
            className={cn(
                'group flex items-start gap-3 rounded-lg border border-transparent px-3 py-2 transition-colors hover:border-border/60 hover:bg-muted/35',
                isHelpOpRequest && 'border-l-2 border-l-amber-500 bg-amber-500/4 hover:bg-amber-500/8',
                isHelpOpReply && 'border-l-2 border-l-emerald-500 bg-emerald-500/4 hover:bg-emerald-500/8'
            )}
        >
            {hasSenderPlayer ? (
                <button
                    type='button'
                    onClick={handleInspectSender}
                    className='mt-0.5 shrink-0 rounded-md transition-opacity hover:opacity-85'
                    title={t('dashboard.playerInspect.title')}
                >
                    <PlayerAvatar uuid={senderUuid} username={senderUsername} size='md' rounded='md' />
                </button>
            ) : (
                <div className='mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted text-muted-foreground'>
                    <Terminal className='size-4' />
                </div>
            )}

            <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-center gap-1.5'>
                    {hasSenderPlayer ? (
                        <button
                            type='button'
                            onClick={handleInspectSender}
                            className='truncate text-xs font-semibold text-foreground underline-offset-2 hover:text-primary hover:underline'
                            title={t('dashboard.playerInspect.title')}
                        >
                            {senderUsername}
                        </button>
                    ) : (
                        <span className='truncate text-xs font-semibold text-foreground'>{senderUsername}</span>
                    )}

                    {isHelpOpReply && targetUsername && (
                        <span className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
                            <ArrowRight className='size-3 text-emerald-500' />
                            <button
                                type='button'
                                onClick={handleInspectTarget}
                                className='font-semibold text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-300'
                                title={t('dashboard.playerInspect.title')}
                            >
                                {targetUsername}
                            </button>
                        </span>
                    )}

                    <time
                        dateTime={entry.createdAt ? new Date(entry.createdAt).toISOString() : undefined}
                        title={formatActionFullDate(entry.createdAt)}
                        className='text-[11px] text-muted-foreground tabular-nums'
                    >
                        {formatActionTimestamp(entry.createdAt)}
                    </time>

                    {entry.serverName && (
                        <ChatMetaBadge tone='server' icon={<Server className='size-2.5' />}>
                            {entry.serverName}
                        </ChatMetaBadge>
                    )}

                    {entry.fromAkko && (
                        <ChatMetaBadge tone='akko' icon={<Globe className='size-2.5' />}>
                            {t('chat.akkoBadge')}
                        </ChatMetaBadge>
                    )}

                    {isFreeze && hasTarget && (
                        <button
                            type='button'
                            onClick={handleInspectTarget}
                            className='inline-flex items-center'
                            title={t('dashboard.playerInspect.title')}
                        >
                            <ChatMetaBadge
                                tone='freezeTarget'
                                icon={<Snowflake className='size-2.5' />}
                                className='cursor-pointer hover:opacity-85'
                            >
                                {t('chat.freezeSessionTarget', {
                                    target: targetUsername || targetUuid || t('common.unknown'),
                                })}
                            </ChatMetaBadge>
                        </button>
                    )}

                    {isHelpOpRequest && (
                        <ChatMetaBadge tone='helpOpRequest'>{t('chat.helpOpRequestBadge')}</ChatMetaBadge>
                    )}

                    {isHelpOpReply && <ChatMetaBadge tone='helpOpReply'>{t('chat.helpOpReplyBadge')}</ChatMetaBadge>}

                    {isHelpOpRequest && canReplyHelpOp && onReplyHelpOp && (
                        <Button
                            type='button'
                            size='xs'
                            variant='outline'
                            onClick={() =>
                                onReplyHelpOp({
                                    uuid: senderUuid,
                                    username: senderUsername,
                                })
                            }
                            className='ml-auto h-5.5 gap-1 border-amber-500/35 bg-background/80 px-2 text-[11px] text-amber-700 hover:bg-amber-500/10 dark:text-amber-300'
                        >
                            <Reply className='size-3' />
                            <span>{t('chat.helpOpReplyAction')}</span>
                        </Button>
                    )}
                </div>

                <div className='mt-1'>
                    <MiniMessageText
                        text={displayText}
                        instance={chatMiniMessage}
                        className='minimessage-content text-[13px] text-foreground'
                    />
                </div>
            </div>
        </div>
    );
}
