import { ArchitectureSection } from './ArchitectureSection';
import { EditionsComparisonSection } from './EditionsComparisonSection';
import { EditorShowcaseSection } from './EditorShowcaseSection';
import { FaqCtaSection } from './FaqCtaSection';
import { HeroSection } from './HeroSection';
import { ModerationSuiteSection } from './ModerationSuiteSection';
import { StaffToolkitSection } from './StaffToolkitSection';

export const LandingContent = () => {
    return (
        <>
            <HeroSection />
            <EditorShowcaseSection />
            <ModerationSuiteSection />
            <StaffToolkitSection />
            <EditionsComparisonSection />
            <ArchitectureSection />
            <FaqCtaSection />
        </>
    );
};
