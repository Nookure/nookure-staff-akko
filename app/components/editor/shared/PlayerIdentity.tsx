import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { PlayerAvatar, type PlayerAvatarSize } from '@/components/user/PlayerAvatar';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { useGlobalModalsStore } from '@/store/player-inspect-store';

interface PlayerIdentityProps {
    username?: string | null;
    uuid?: string | null;
    avatarSize?: PlayerAvatarSize;
    showUuid?: boolean;
    showStatus?: boolean;
    isOnline?: boolean;
    copyable?: boolean;
    inspectable?: boolean;
    fallbackLabel?: string;
    className?: string;
}

export function PlayerIdentity({
    username,
    uuid,
    avatarSize = 'sm',
    showUuid = false,
    showStatus = false,
    isOnline = true,
    copyable = false,
    inspectable = false,
    fallbackLabel,
    className,
}: PlayerIdentityProps) {
    const { t } = useTranslation();
    const inspectPlayer = useGlobalModalsStore((state) => state.inspectPlayer);
    const [copied, setCopied] = React.useState(false);

    const hasIdentity = Boolean((username && username.trim().length > 0) || (uuid && uuid.trim().length > 0));
    const displayName = username && username.trim().length > 0 ? username : fallbackLabel || t('common.system');
    const shortUuid = uuid ? `${uuid.slice(0, 8)}...` : null;

    const handleCopy = (event: React.MouseEvent) => {
        event.stopPropagation();
        const textToCopy = uuid || username;
        if (!textToCopy) return;
        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const handleInspect = (event: React.MouseEvent) => {
        if (!inspectable || !hasIdentity) return;
        event.stopPropagation();
        inspectPlayer({ username, uuid });
    };

    return (
        <div className={cn('flex min-w-0 items-center gap-2', className)}>
            <PlayerAvatar
                uuid={uuid}
                username={username}
                size={avatarSize}
                showStatus={showStatus}
                isOnline={isOnline}
            />
            <div className='flex min-w-0 flex-col'>
                <div className='flex items-center gap-1'>
                    {inspectable && hasIdentity ? (
                        <button
                            type='button'
                            onClick={handleInspect}
                            className='truncate text-left text-xs font-medium text-foreground underline-offset-2 hover:text-primary hover:underline'
                            title={t('dashboard.playerInspect.title')}
                        >
                            {displayName}
                        </button>
                    ) : (
                        <span className='truncate text-xs font-medium text-foreground'>{displayName}</span>
                    )}
                    {copyable && (uuid || username) && (
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            onClick={handleCopy}
                            className='size-5 text-muted-foreground hover:text-foreground'
                            title={uuid ? t('common.copyUuid') : t('common.copyUsername')}
                        >
                            {copied ? <Check className='size-3 text-emerald-500' /> : <Copy className='size-3' />}
                        </Button>
                    )}
                </div>
                {showUuid && shortUuid && (
                    <span className='truncate font-mono text-[10px] text-muted-foreground'>{shortUuid}</span>
                )}
            </div>
        </div>
    );
}
