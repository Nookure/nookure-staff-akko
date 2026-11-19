import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

export type PlayerAvatarSize = 'xs' | 'sm' | 'base' | 'md' | 'lg' | 'xl';
export type PlayerAvatarRounded = 'sm' | 'md' | 'lg' | 'full';

export interface PlayerAvatarProps {
    uuid?: string | null;
    username?: string | null;
    fallbackText?: string;
    size?: PlayerAvatarSize;
    imgSize?: number;
    rounded?: PlayerAvatarRounded;
    showStatus?: boolean;
    isOnline?: boolean;
    statusTitle?: string;
    className?: string;
    avatarClassName?: string;
}

const SIZE_CLASSES: Record<PlayerAvatarSize, { avatar: string; text: string; dot: string }> = {
    xs: { avatar: 'size-4.5', text: 'text-[8px]', dot: 'size-1.5' },
    sm: { avatar: 'size-6', text: 'text-[9px]', dot: 'size-2' },
    base: { avatar: 'size-7', text: 'text-[10px]', dot: 'size-2' },
    md: { avatar: 'size-8', text: 'text-[11px]', dot: 'size-2.5' },
    lg: { avatar: 'size-9', text: 'text-xs', dot: 'size-2.5' },
    xl: { avatar: 'size-10', text: 'text-sm', dot: 'size-3' },
};

const ROUNDED_CLASSES: Record<PlayerAvatarRounded, string> = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
};

/**
 * Generates the mc-heads avatar image URL based on UUID or username.
 */
export const getPlayerAvatarUrl = (
    uuid?: string | null,
    username?: string | null,
    imgSize = 64
): string | undefined => {
    if (uuid && uuid.trim() !== '') {
        return `https://mc-heads.net/avatar/${uuid.trim()}/${imgSize}`;
    }
    if (username && username.trim() !== '') {
        return `https://mc-heads.net/avatar/${username.trim()}/${imgSize}`;
    }
    return undefined;
};

/**
 * Reusable Player / User Avatar component for Minecraft heads.
 * Handles UUID / Username fallbacks, initial generation, sizing, and online status indicators.
 */
export const PlayerAvatar = ({
    uuid,
    username,
    fallbackText,
    size = 'md',
    imgSize = 64,
    rounded = 'md',
    showStatus = false,
    isOnline = true,
    statusTitle,
    className,
    avatarClassName,
}: PlayerAvatarProps) => {
    const avatarUrl = getPlayerAvatarUrl(uuid, username, imgSize);
    const sizeConfig = SIZE_CLASSES[size] || SIZE_CLASSES.md;
    const roundedClass = ROUNDED_CLASSES[rounded] || ROUNDED_CLASSES.md;

    const initials = (() => {
        if (fallbackText) return fallbackText;
        if (username && username.trim() !== '') {
            return username.trim().slice(0, 2).toUpperCase();
        }
        if (uuid && uuid.trim() !== '') {
            return uuid.trim().slice(0, 2).toUpperCase();
        }
        return '??';
    })();

    const avatarElement = (
        <Avatar
            className={cn(
                sizeConfig.avatar,
                roundedClass,
                'shrink-0 bg-muted ring-1 ring-border/50',
                avatarClassName,
                !showStatus && className
            )}
        >
            {avatarUrl && <AvatarImage src={avatarUrl} alt={username || uuid || 'Player Avatar'} />}
            <AvatarFallback
                className={cn(roundedClass, sizeConfig.text, 'bg-muted font-semibold text-muted-foreground')}
            >
                {initials}
            </AvatarFallback>
        </Avatar>
    );

    if (!showStatus) {
        return avatarElement;
    }

    return (
        <div className={cn('relative inline-flex shrink-0', className)}>
            {avatarElement}
            <span
                className={cn(
                    'absolute -right-0.5 -bottom-0.5 rounded-full ring-2 ring-background',
                    sizeConfig.dot,
                    isOnline ? 'bg-emerald-500' : 'bg-zinc-400'
                )}
                title={statusTitle}
            />
        </div>
    );
};

export default PlayerAvatar;
