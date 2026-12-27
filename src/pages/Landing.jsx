import LandingNav          from "../components/landing/LandingNav";
import LandingHero         from "../components/landing/LandingHero";
import JoyFace             from "../components/landing/JoyFace";
import SocialProofBar      from "../components/landing/SocialProofBar";
import ProblemSection      from "../components/landing/ProblemSection";
import FeaturesSection     from "../components/landing/FeaturesSection";
import HowItWorksSection   from "../components/landing/HowItWorksSection";
import CapitalSection      from "../components/landing/CapitalSection";
import PosSection          from "../components/landing/PosSection";
import TestimonialsSection from "../components/landing/TestimonialsSection";
import PricingSection      from "../components/landing/PricingSection";
import SupportSection      from "../components/landing/SupportSection";
import CtaSection          from "../components/landing/CtaSection";
import LandingFooter       from "../components/landing/LandingFooter";
import WhatsAppChat        from "../components/WhatsAppChat";

export default function Landing() {
  return (
    <div className="ll-landing ll-landing-flow min-h-screen bg-[#0a0a0f] font-sans antialiased" style={{ overflowX: "clip" }}>
      <LandingNav />
      <LandingHero />
      <SocialProofBar />
      <ProblemSection />
      <FeaturesSection />
      <HowItWorksSection />
      <CapitalSection />
      <PosSection />
      <JoyFace />
      <TestimonialsSection />
      <PricingSection />
      <SupportSection />
      <CtaSection />
      <LandingFooter />
      <WhatsAppChat context="landing" />
    </div>
  );
}
