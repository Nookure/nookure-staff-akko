import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLandingMode } from './landing-context';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export interface ScrollRevealProps {
    children: ReactNode;
    delay?: number;
    y?: number;
    className?: string;
}

/**
 * Smooth scroll-triggered reveal for web landing sections.
 * Automatically renders statically (no animation) in /builtbybit export mode
 * and respects prefers-reduced-motion.
 */
export const ScrollReveal = ({ children, delay = 0, y = 20, className }: ScrollRevealProps) => {
    const { isExport } = useLandingMode();
    const reducedMotion = useReducedMotion();

    if (isExport || reducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{
                duration: 0.55,
                delay,
                ease: EASE_OUT_EXPO,
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
};

export interface ScrollStaggerProps {
    children: ReactNode;
    className?: string;
}

export const ScrollStagger = ({ children, className }: ScrollStaggerProps) => {
    const { isExport } = useLandingMode();
    const reducedMotion = useReducedMotion();

    if (isExport || reducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            initial='hidden'
            whileInView='visible'
            viewport={{ once: true, amount: 'some' }}
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        staggerChildren: 0.07,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
};

export const ScrollStaggerItem = ({ children, className }: { children: ReactNode; className?: string }) => {
    const { isExport } = useLandingMode();
    const reducedMotion = useReducedMotion();

    if (isExport || reducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 18 },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: {
                        duration: 0.5,
                        ease: EASE_OUT_EXPO,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
};
