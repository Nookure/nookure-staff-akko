import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/i18n/i18n';
import { MAX_CHAT_MESSAGE_LENGTH, type HelpOpReplyTarget, type SupportedChatType } from '@/lib/chat';
import { cn } from '@/lib/utils';
import { ChatType } from '@/protocol/chat';
import { AlertCircle, Lock, Send, Snowflake } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';
import { HelpOpTargetPicker } from './HelpOpTargetPicker';

interface ChatComposerProps {
    channel: SupportedChatType;
    canSend: boolean;
    sending: boolean;
    sendError: string | null;
    helpOpTarget: HelpOpReplyTarget | null;
    inputRef: RefObject<HTMLTextAreaElement | null>;
    onChangeHelpOpTarget: (target: HelpOpReplyTarget | null) => void;
    onClearError: () => void;
    onSendMessage: (message: string) => Promise<boolean>;
}

export function ChatComposer({
    channel,
    canSend,
    sending,
    sendError,
    helpOpTarget,
    inputRef,
    onChangeHelpOpTarget,
    onClearError,
    onSendMessage,
}: ChatComposerProps) {
    const { t } = useTranslation();
    const [message, setMessage] = useState('');
    const [localValidationError, setLocalValidationError] = useState<string | null>(null);

    useEffect(() => {
        setLocalValidationError(null);
    }, [channel, helpOpTarget]);

    if (channel === ChatType.CHAT_FREEZE) {
        return (
            <div className='flex shrink-0 items-center gap-2 border-t border-border/70 bg-muted/25 px-4 py-3 text-xs text-muted-foreground'>
                <Snowflake className='size-4 shrink-0 text-sky-500' />
                <span>{t('chat.readOnlyFreeze')}</span>
            </div>
        );
    }

    if (!canSend) {
        return (
            <div className='flex shrink-0 items-center gap-2 border-t border-border/70 bg-muted/25 px-4 py-3 text-xs text-muted-foreground'>
                <Lock className='size-4 shrink-0' />
                <span>{t('chat.readOnlyNoPermission')}</span>
            </div>
        );
    }

    const trimmed = message.trim();
    const trimmedLength = trimmed.length;
    const isTooLong = trimmedLength > MAX_CHAT_MESSAGE_LENGTH;
    const isHelpOp = channel === ChatType.CHAT_HELPOP;
    const missingHelpOpTarget = isHelpOp && !helpOpTarget;

    const placeholder =
        channel === ChatType.CHAT_PUBLIC
            ? t('chat.placeholderPublic')
            : channel === ChatType.CHAT_STAFF
              ? t('chat.placeholderStaff')
              : helpOpTarget
                ? t('chat.placeholderHelpOp', { target: helpOpTarget.username })
                : t('chat.placeholderHelpOpNoTarget');

    const activeError = localValidationError || sendError;

    const submit = async () => {
        if (sending) return;

        if (!trimmed) {
            setLocalValidationError(t('chat.messageEmpty'));
            return;
        }
        if (isTooLong) {
            setLocalValidationError(t('chat.messageTooLong', { max: MAX_CHAT_MESSAGE_LENGTH }));
            return;
        }
        if (missingHelpOpTarget) {
            setLocalValidationError(t('chat.targetRequired'));
            return;
        }

        setLocalValidationError(null);
        const ok = await onSendMessage(trimmed);
        if (ok) {
            setMessage('');
        }
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void submit();
        }
    };

    return (
        <div className='flex shrink-0 flex-col gap-2.5 border-t border-border/70 bg-muted/15 px-4 py-3'>
            {isHelpOp && (
                <HelpOpTargetPicker
                    target={helpOpTarget}
                    onSelectTarget={(next) => {
                        onChangeHelpOpTarget(next);
                        onClearError();
                    }}
                    disabled={sending}
                />
            )}

            {activeError && (
                <Alert variant='destructive' className='py-2'>
                    <AlertCircle className='size-4' />
                    <AlertDescription className='text-xs'>{activeError}</AlertDescription>
                </Alert>
            )}

            <div className='flex items-end gap-2'>
                <div className='relative flex-1'>
                    <Textarea
                        ref={inputRef}
                        rows={1}
                        value={message}
                        onChange={(e) => {
                            setMessage(e.target.value);
                            if (localValidationError) setLocalValidationError(null);
                            if (sendError) onClearError();
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        disabled={sending}
                        aria-invalid={isTooLong}
                        className='max-h-28 min-h-9 resize-none bg-background py-2 pr-16 text-xs md:text-xs'
                    />
                    <span
                        className={cn(
                            'pointer-events-none absolute right-2.5 bottom-2 text-[10px] tabular-nums',
                            isTooLong ? 'font-semibold text-destructive' : 'text-muted-foreground'
                        )}
                    >
                        {t('chat.charCount', { count: trimmedLength, max: MAX_CHAT_MESSAGE_LENGTH })}
                    </span>
                </div>

                <Button
                    type='button'
                    size='sm'
                    disabled={sending || trimmedLength === 0 || isTooLong || missingHelpOpTarget}
                    onClick={() => void submit()}
                    className='h-9 shrink-0 gap-1.5 px-3'
                >
                    {sending ? <Spinner className='size-3.5' /> : <Send className='size-3.5' />}
                    <span>{sending ? t('chat.sending') : t('chat.send')}</span>
                </Button>
            </div>
        </div>
    );
}
