import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PlayerAvatar } from '@/components/user/PlayerAvatar';
import { useTranslation } from '@/i18n/i18n';
import type { HelpOpReplyTarget } from '@/lib/chat';
import { useServerStore } from '@/store/server-store';
import { ChevronsUpDown, Shield, UserCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';

interface HelpOpTargetPickerProps {
    target: HelpOpReplyTarget | null;
    onSelectTarget: (target: HelpOpReplyTarget | null) => void;
    disabled?: boolean;
}

export function HelpOpTargetPicker({ target, onSelectTarget, disabled = false }: HelpOpTargetPickerProps) {
    const { t } = useTranslation();
    const players = useServerStore((state) => state.players);
    const [open, setOpen] = useState(false);

    const sortedPlayers = useMemo(() => [...players].sort((a, b) => a.username.localeCompare(b.username)), [players]);

    const isSelectedTargetOnline = useMemo(() => {
        if (!target) return false;
        return players.some(
            (player) =>
                (target.uuid && player.uuid === target.uuid) ||
                player.username.toLowerCase() === target.username.toLowerCase()
        );
    }, [players, target]);

    return (
        <div className='flex flex-wrap items-center gap-2'>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger
                    render={
                        <Button
                            type='button'
                            size='xs'
                            variant='outline'
                            disabled={disabled}
                            className='h-7 gap-1.5 text-xs'
                        />
                    }
                >
                    <UserCheck className='size-3.5 text-muted-foreground' />
                    <span>{target ? t('chat.changeTarget') : t('chat.selectTarget')}</span>
                    <ChevronsUpDown className='size-3 text-muted-foreground' />
                </PopoverTrigger>
                <PopoverContent align='start' side='top' className='w-72 p-0'>
                    <Command>
                        <CommandInput placeholder={t('chat.searchOnlinePlayers')} />
                        <CommandList>
                            <CommandEmpty>{t('chat.noOnlinePlayers')}</CommandEmpty>
                            <CommandGroup>
                                {sortedPlayers.map((player) => {
                                    const isSelected = Boolean(
                                        target &&
                                        ((target.uuid && player.uuid === target.uuid) ||
                                            player.username.toLowerCase() === target.username.toLowerCase())
                                    );
                                    return (
                                        <CommandItem
                                            key={player.uuid || player.username}
                                            value={`${player.username} ${player.uuid}`}
                                            data-checked={isSelected}
                                            onSelect={() => {
                                                onSelectTarget({
                                                    uuid: player.uuid || undefined,
                                                    username: player.username,
                                                });
                                                setOpen(false);
                                            }}
                                        >
                                            <PlayerAvatar
                                                uuid={player.uuid}
                                                username={player.username}
                                                size='xs'
                                                showStatus
                                                isOnline
                                            />
                                            <span className='truncate text-xs'>{player.username}</span>
                                            {player.isStaff && (
                                                <Badge variant='secondary' className='ml-auto gap-1 text-[10px]'>
                                                    <Shield className='size-2.5' />
                                                    {t('players.staffBadge')}
                                                </Badge>
                                            )}
                                        </CommandItem>
                                    );
                                })}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {target && (
                <div className='inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 py-0.5 pr-1 pl-1.5 text-xs'>
                    <span className='text-[11px] text-muted-foreground'>{t('chat.replyingTo')}</span>
                    <PlayerAvatar
                        uuid={target.uuid}
                        username={target.username}
                        size='xs'
                        showStatus
                        isOnline={isSelectedTargetOnline}
                    />
                    <span className='font-medium text-foreground'>{target.username}</span>
                    {!isSelectedTargetOnline && (
                        <Badge
                            variant='outline'
                            className='h-4 border-amber-500/40 px-1 text-[10px] text-amber-600 dark:text-amber-300'
                        >
                            {t('chat.targetOfflineHint')}
                        </Badge>
                    )}
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        onClick={() => onSelectTarget(null)}
                        disabled={disabled}
                        className='size-4.5 rounded-full text-muted-foreground hover:text-foreground'
                        title={t('common.close')}
                    >
                        <X className='size-3' />
                    </Button>
                </div>
            )}
        </div>
    );
}
