import { LandingHeader } from '../../sections/landing/LandingHeader';
import { HeroSection } from '../../sections/landing/HeroSection';

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-brand-text">
      <LandingHeader activeSection="trang-chu" />
      <main className="flex-1">
        <HeroSection />
      </main>
    </div>
  );
}
