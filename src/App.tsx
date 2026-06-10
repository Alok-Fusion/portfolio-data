import { useEffect, useState } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import ParticleBackground from '@/components/ParticleBackground';
import ResumeTab from '@/components/ResumeTab';
import Hero from '@/sections/Hero';
import About from '@/sections/About';
import Skills from '@/sections/Skills';
import Projects from '@/sections/Projects';
import Research from '@/sections/Research';
import Experience from '@/sections/Experience';
import Education from '@/sections/Education';
import Hackathons from '@/sections/Hackathons';
import Writing from '@/sections/Writing';
import Contact from '@/sections/Contact';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function App() {
  const [activeView, setActiveView] = useState<'portfolio' | 'resume'>('portfolio');

  useEffect(() => {
    // Initialize smooth scroll behavior
    document.documentElement.style.scrollBehavior = 'smooth';

    // Refresh ScrollTrigger on load
    ScrollTrigger.refresh();

    // Handle reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      gsap.globalTimeline.timeScale(0);
    }

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  useEffect(() => {
    const setViewFromHash = () => {
      setActiveView(window.location.hash === '#resume' ? 'resume' : 'portfolio');
    };

    setViewFromHash();
    window.addEventListener('hashchange', setViewFromHash);
    return () => window.removeEventListener('hashchange', setViewFromHash);
  }, []);

  const handleViewChange = (view: 'portfolio' | 'resume') => {
    setActiveView(view);

    if (view === 'resume') {
      window.history.pushState(null, '', '#resume');
    } else {
      window.history.pushState(null, '', window.location.pathname);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => ScrollTrigger.refresh(), 0);
  };

  return (
    <ThemeProvider>
      <div className="relative min-h-screen bg-background text-foreground transition-colors duration-300">
        {activeView === 'portfolio' && <ParticleBackground />}

        {/* Navigation */}
        <Navigation activeView={activeView} onViewChange={handleViewChange} />

        {/* Main Content */}
        <main className="relative z-10">
          {activeView === 'resume' ? (
            <ResumeTab />
          ) : (
            <>
              <Hero />
              <About />
              <Skills />
              <Projects />
              <Research />
              <Experience />
              <Education />
              <Hackathons />
              <Writing />
              <Contact />
            </>
          )}
        </main>

        {/* Footer */}
        {activeView === 'portfolio' && <Footer />}
      </div>
    </ThemeProvider>
  );
}

export default App;
