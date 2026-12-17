import { ChatExplorer } from '@/components/editor/chat/ChatExplorer';

const Chat = () => {
    return (
        <div className='flex h-[calc(100svh-var(--header-height)-1rem)] min-h-[520px] flex-1 flex-col p-4 lg:p-6'>
            <ChatExplorer />
        </div>
    );
};

export default Chat;
