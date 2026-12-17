import { useEffect, useRef, type HTMLAttributes } from 'react';
import { MiniMessage } from 'minimessage-js';

// Shared default instance to avoid recreating it on every render
const defaultMiniMessage = MiniMessage.miniMessage();

export interface MiniMessageTextProps extends HTMLAttributes<HTMLSpanElement> {
    /** Raw MiniMessage string to parse and render */
    text: string;
    /** Optional custom MiniMessage instance (e.g., with translations or resource packs) */
    instance?: MiniMessage;
}

export function MiniMessageText({ text, instance = defaultMiniMessage, ...rest }: MiniMessageTextProps) {
    const containerRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) return;

        // Clear previous DOM nodes before rendering the new component
        element.replaceChildren();

        const component = instance.deserialize(text);
        instance.toHTML(component, element);

        return () => {
            // Clean up rendered nodes on unmount or before the next effect run
            element.replaceChildren();
        };
    }, [text, instance]);

    return <span ref={containerRef} {...rest} />;
}
