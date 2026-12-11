import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { NAV_ITEMS } from '../../data/landingContent';
import { LandingHeader } from '../../sections/landing/LandingHeader';
import { HeroSection } from '../../sections/landing/HeroSection';
import { QuizSection } from '../../sections/landing/QuizSection';
import { SolutionsSection } from '../../sections/landing/SolutionsSection';
import { FeaturesSection } from '../../sections/landing/FeaturesSection';
import { AudienceSection } from '../../sections/landing/AudienceSection';
import { AboutSection } from '../../sections/landing/AboutSection';
import { FinalCtaSection } from '../../sections/landing/FinalCtaSection';
import { LandingFooter } from '../../sections/landing/LandingFooter';
import { SkillPassportModal } from '../../sections/landing/SkillPassportModal';
import { AuthModal } from '../../features/auth/AuthModal';

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState('trang-chu');
  const [passportModalOpen, setPassportModalOpen] = useState(false);
  const [activeRoleId, setActiveRoleId] = useState('school');
  const [authModalState, setAuthModalState] = useState(() => {
    const authParam = searchParams.get('auth');
    if (authParam === 'login' || authParam === 'register') {
      return { isOpen: true, mode: authParam };
    }
    return { isOpen: false, mode: 'login' };
  });

  useEffect(() => {
    const authParam = searchParams.get('auth');
    if (authParam === 'login' || authParam === 'register') {
      setAuthModalState({ isOpen: true, mode: authParam });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const sectionIds = NAV_ITEMS.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0.01 }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <LandingHeader
        activeSection={activeSection}
        onOpenAuthModal={(mode) => setAuthModalState({ isOpen: true, mode })}
      />
      <main className="flex-1">
        <HeroSection onOpenSamplePassport={() => setPassportModalOpen(true)} />
        <QuizSection onOpenSamplePassport={() => setPassportModalOpen(true)} />
        <SolutionsSection onSelectRolePreview={setActiveRoleId} />
        <FeaturesSection
          onOpenSamplePassport={() => setPassportModalOpen(true)}
        />
        <AudienceSection
          activeRoleId={activeRoleId}
          onChangeRole={setActiveRoleId}
        />
        <AboutSection />
        <FinalCtaSection
          onOpenRegister={() =>
            setAuthModalState({ isOpen: true, mode: 'register' })
          }
        />
      </main>
      <LandingFooter />
      <SkillPassportModal
        isOpen={passportModalOpen}
        onClose={() => setPassportModalOpen(false)}
      />
      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        onClose={() => setAuthModalState((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
