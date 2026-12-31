import { useEffect, useRef, type HTMLAttributes } from 'react';
import { MiniMessage } from 'minimessage-js';

// Shared default instance to avoid recreating it on every render
const defaultMiniMessage = MiniMessage.miniMessage();

const HAS_SURROGATE_PAIR_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]/;
const SURROGATE_PAIR_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]/g;
const PLACEHOLDER_RANGES: readonly [number, number][] = [
    [0xfdd0, 0xfdef],
    [0xe000, 0xf8ff],
];

/**
 * Replaces astral-plane Unicode surrogate pairs (code points > 0xFFFF, e.g. emojis/flags)
 * with unused single-code-unit BMP placeholders before passing text to `minimessage-js`,
 * whose internal `CharacterImpl` rejects code points outside `0..65535`.
 */
function maskAstralCharacters(input: string): { masked: string; restoreMap: Map<string, string> | null } {
    if (!HAS_SURROGATE_PAIR_REGEX.test(input)) {
        return { masked: input, restoreMap: null };
    }

    const usedCodes = new Set<number>();
    for (let i = 0; i < input.length; i++) {
        usedCodes.add(input.charCodeAt(i));
    }

    let rangeIdx = 0;
    let code = PLACEHOLDER_RANGES[0][0];

    const allocPlaceholder = (): string | null => {
        while (rangeIdx < PLACEHOLDER_RANGES.length) {
            const [, end] = PLACEHOLDER_RANGES[rangeIdx];
            if (code > end) {
                rangeIdx++;
                if (rangeIdx < PLACEHOLDER_RANGES.length) {
                    code = PLACEHOLDER_RANGES[rangeIdx][0];
                }
                continue;
            }
            const candidate = code++;
            if (!usedCodes.has(candidate)) {
                usedCodes.add(candidate);
                return String.fromCharCode(candidate);
            }
        }
        return null;
    };

    const forwardMap = new Map<string, string>();
    const restoreMap = new Map<string, string>();

    const masked = input.replace(SURROGATE_PAIR_REGEX, (pair) => {
        const existing = forwardMap.get(pair);
        if (existing) {
            return existing;
        }
        const placeholder = allocPlaceholder();
        if (!placeholder) {
            return '\uFFFD';
        }
        forwardMap.set(pair, placeholder);
        restoreMap.set(placeholder, pair);
        return placeholder;
    });

    return { masked, restoreMap };
}

function restoreAstralCharacters(root: Node, restoreMap: Map<string, string>): void {
    if (restoreMap.size === 0) return;

    const pattern = new RegExp([...restoreMap.keys()].join('|'), 'g');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node: Node | null = walker.nextNode();

    while (node) {
        const value = node.nodeValue;
        if (value) {
            const restored = value.replace(pattern, (placeholder) => restoreMap.get(placeholder) ?? placeholder);
            if (restored !== value) {
                node.nodeValue = restored;
            }
        }
        node = walker.nextNode();
    }
}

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

        try {
            const { masked, restoreMap } = maskAstralCharacters(text);
            const component = instance.deserialize(masked);
            instance.toHTML(component, element);
            if (restoreMap) {
                restoreAstralCharacters(element, restoreMap);
            }
        } catch (err) {
            console.warn('Failed to render MiniMessage text, falling back to plain text:', err);
            element.replaceChildren();
            element.textContent = text;
        }

        return () => {
            // Clean up rendered nodes on unmount or before the next effect run
            element.replaceChildren();
        };
    }, [text, instance]);

    return <span ref={containerRef} {...rest} />;
}
