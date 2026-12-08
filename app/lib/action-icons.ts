import {
    IconActivity,
    IconAlertTriangle,
    IconArrowsRightLeft,
    IconBackpack,
    IconBan,
    IconCheck,
    IconClockPause,
    IconCompass,
    IconEdit,
    IconEyeOff,
    IconFlame,
    IconGavel,
    IconHistory,
    IconLock,
    IconLogin,
    IconLogout,
    IconMessage,
    IconMicrophone,
    IconMicrophoneOff,
    IconNetwork,
    IconNote,
    IconQuestionMark,
    IconRobot,
    IconShield,
    IconShieldCheck,
    IconShieldOff,
    IconSnowflake,
    IconTerminal2,
    IconTrash,
    IconUserCheck,
    IconUsers,
    IconUserX,
    type Icon,
} from '@tabler/icons-react';

const ACTION_ICON_MAP: Record<string, Icon> = {
    IconActivity,
    IconAlertTriangle,
    IconArrowsRightLeft,
    IconBackpack,
    IconBan,
    IconCheck,
    IconClockPause,
    IconCompass,
    IconEdit,
    IconEyeOff,
    IconFlame,
    IconGavel,
    IconHistory,
    IconLock,
    IconLogin,
    IconLogout,
    IconMessage,
    IconMicrophone,
    IconMicrophoneOff,
    IconNetwork,
    IconNote,
    IconQuestionMark,
    IconRobot,
    IconShield,
    IconShieldCheck,
    IconShieldOff,
    IconSnowflake,
    IconTerminal2,
    IconTrash,
    IconUserCheck,
    IconUsers,
    IconUserX,
};

const formatTablerIconName = (name?: string): string => {
    if (!name) return '';
    const trimmed = name.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('Icon')) return trimmed;

    const cleaned = trimmed.startsWith('icon-') ? trimmed.slice(5) : trimmed;
    const pascalCase = cleaned
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');

    return `Icon${pascalCase}`;
};

export const getActionIcon = (iconName?: string): Icon => {
    const key = formatTablerIconName(iconName);
    return ACTION_ICON_MAP[key] ?? IconActivity;
};
