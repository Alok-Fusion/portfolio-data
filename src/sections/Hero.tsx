import { Button } from '@/components/ui/button';
import { portfolioContent } from '@/data/portfolioContent';
import gsap from 'gsap';
import { ArrowDown, BookOpenText, Github, Linkedin, Mail, Sparkles } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';

// Lazy load the 3D scene to prevent blocking initial render
const Hero3DScene = lazy(() => import('@/components/Hero3DScene'));
const { profile, hero } = portfolioContent;

const floatingClassNames = [
  'absolute top-[20%] left-[10%] bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
  'absolute top-[30%] right-[15%] bg-purple-500/10 border-purple-500/20 text-purple-400',
  'absolute bottom-[25%] left-[15%] bg-pink-500/10 border-pink-500/20 text-pink-400',
  'absolute bottom-[35%] right-[10%] bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
];

function useCountUp(target: string, duration = 1500) {
  const [display, setDisplay] = useState('0');

  useEffect(() => {
    // No "ran once" guard: React StrictMode runs effects twice in dev, and a
    // guard left the first run's timer cleared and the counter stuck at 0.
    const isPercent = target.endsWith('%');
    const hasPlus = target.includes('+');
    const numStr = target.replace(/[%+]/g, '');
    const numVal = parseFloat(numStr);
    const isFloat = numStr.includes('.');
    const steps = 40;
    const stepTime = duration / steps;
    let step = 0;

    const interval = setInterval(() => {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = numVal * eased;
      let formatted = isFloat ? current.toFixed(numStr.split('.')[1]?.length || 1) : Math.round(current).toString();
      if (isPercent) formatted += '%';
      if (hasPlus) formatted += '+';
      if (step >= steps) {
        clearInterval(interval);
        setDisplay(target);
        return;
      }
      setDisplay(formatted);
    }, stepTime);

    return () => clearInterval(interval);
  }, [target, duration]);

  return display;
}

function StatItem({ value, label }: { value: string; label: string }) {
  const display = useCountUp(value);
  return (
    <div className="text-center">
      <p className="text-2xl sm:text-3xl font-bold text-gradient">{display}</p>
      <p className="text-xs sm:text-sm text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

/** Colour at position t (0..1) along the indigo, purple, pink gradient. */
function gradientAt(t: number) {
  const stops = [[99, 102, 241], [168, 85, 247], [236, 72, 153]];
  const k = t < 0.5 ? 0 : 1;
  const f = t * 2 - k;
  return `rgb(${stops[k].map((v, c) => Math.round(v + (stops[k + 1][c] - v) * f)).join(',')})`;
}

export default function Hero() {
  const heroRef = useRef<HTMLDivElement>(null);
  const greetingRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const roleRef = useRef<HTMLParagraphElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const socialsRef = useRef<HTMLDivElement>(null);
  const techStackRef = useRef<HTMLDivElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [roleIndex, setRoleIndex] = useState(0);

  // Typewriter role cycling
  useEffect(() => {
    const interval = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % hero.roles.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Timeline for entrance animations
      const tl = gsap.timeline({ delay: 0.2 });

      // Greeting - fade in with blur
      tl.fromTo(
        greetingRef.current,
        { opacity: 0, filter: 'blur(10px)', y: 20 },
        { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.6, ease: 'power2.out' }
      );

      // Name - character by character reveal with stagger
      const nameChars = nameRef.current?.querySelectorAll('.char');
      if (nameChars) {
        tl.fromTo(
          nameChars,
          { opacity: 0, y: 50, rotateX: -90 },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            duration: 0.05,
            stagger: 0.03,
            ease: 'back.out(1.7)',
          },
          '-=0.3'
        );
      }

      // Role - slide in with glow
      tl.fromTo(
        roleRef.current,
        { opacity: 0, x: -30, filter: 'blur(5px)' },
        { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.7, ease: 'power3.out' },
        '-=0.2'
      );

      // Description - fade up
      tl.fromTo(
        descRef.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' },
        '-=0.4'
      );

      // Stats row
      if (statsRef.current) {
        tl.fromTo(
          statsRef.current,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
          '-=0.3'
        );
      }

      // CTA buttons - scale up with bounce
      tl.fromTo(
        ctaRef.current,
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.7)' },
        '-=0.3'
      );

      // Social links - stagger from bottom
      const socialItems = socialsRef.current?.children;
      if (socialItems) {
        tl.fromTo(
          socialItems,
          { opacity: 0, y: 20, scale: 0 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.4,
            stagger: 0.1,
            ease: 'back.out(2)',
          },
          '-=0.2'
        );
      }

      // Tech stack - fade in with stagger
      const techItems = techStackRef.current?.children;
      if (techItems) {
        tl.fromTo(
          techItems,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            stagger: 0.05,
            ease: 'power2.out',
          },
          '-=0.3'
        );
      }

      // Floating elements animation
      const floatingItems = floatingRef.current?.children;
      if (floatingItems) {
        gsap.fromTo(
          floatingItems,
          { opacity: 0, scale: 0 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.6,
            stagger: 0.15,
            ease: 'back.out(2)',
            delay: 1,
          }
        );

        // Continuous floating animation
        Array.from(floatingItems).forEach((item, i) => {
          gsap.to(item, {
            y: `${Math.sin(i) * 15}`,
            x: `${Math.cos(i) * 10}`,
            duration: 3 + i * 0.5,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const scrollToProjects = () => {
    const element = document.querySelector('#projects');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Split headline into characters
  const nameText = hero.headline;
  const nameChars = nameText.split('').map((char, i) => (
    <span key={i} className="char inline-block" style={{ whiteSpace: char === ' ' ? 'pre' : 'normal', color: gradientAt(i / Math.max(1, nameText.length - 1)) }}>
      {char}
    </span>
  ));

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* 3D Background Scene with fallback */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Static fallback background */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '5s', animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '2s' }} />
      </div>

      {/* 3D Canvas overlay */}
      <Suspense fallback={null}>
        <Hero3DScene />
      </Suspense>

      {/* Floating Elements */}
      <div ref={floatingRef} className="absolute inset-0 pointer-events-none overflow-hidden">
        {hero.floaters.map((label, index) => (
          <div
            key={label}
            className={`${floatingClassNames[index]} px-4 py-2 rounded-full border text-sm font-medium backdrop-blur-sm`}
          >
            {index === 0 && <Sparkles className="h-4 w-4 inline mr-2" />}
            {label}
          </div>
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          {/* Badge */}
          <div
            ref={greetingRef}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {hero.badge}
          </div>

          {/* Name */}
          <h1
            ref={nameRef}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4"
            style={{ perspective: '1000px' }}
          >
            <span>{nameChars}</span>
          </h1>

          {/* Role — Typewriter */}
          <p
            ref={roleRef}
            className="text-xl sm:text-2xl md:text-3xl font-semibold text-foreground mb-6 h-10"
          >
            <span className="text-indigo-500 relative transition-all duration-500">
              {hero.roles[roleIndex]}
              <span className="absolute -bottom-1 left-0 w-full h-0.5 bg-gradient-to-r from-indigo-500 to-purple-500" />
            </span>
          </p>

          {/* Tagline */}
          <p
            ref={descRef}
            className="max-w-2xl mx-auto text-base md:text-lg text-muted-foreground mb-8 leading-relaxed"
          >
            {hero.tagline}
          </p>

          {/* Stats Row */}
          <div
            ref={statsRef}
            className="flex items-center justify-center gap-6 sm:gap-10 mb-10 py-4 px-6 rounded-2xl bg-secondary/30 border border-border/50 max-w-2xl mx-auto"
          >
            {hero.stats.map((stat, i) => (
              <StatItem key={i} value={stat.value} label={stat.label} />
            ))}
          </div>

          {/* CTA Buttons */}
          <div ref={ctaRef} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <Button
              size="lg"
              onClick={scrollToProjects}
              className="bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-base font-semibold rounded-full glow-indigo transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-indigo-500/30"
            >
              View Projects
              <ArrowDown className="ml-2 h-5 w-5 animate-bounce" />
            </Button>
            <button
              onClick={() => window.print()}
              className="px-8 py-3 text-base font-semibold text-foreground border-2 border-border hover:border-indigo-500 rounded-full transition-all duration-300 hover:text-indigo-500 hover:scale-105"
            >
              Download Resume
            </button>
          </div>

          {/* Social Links */}
          <div ref={socialsRef} className="flex items-center justify-center gap-4 mb-12">
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-full bg-secondary hover:bg-indigo-500/10 text-muted-foreground hover:text-indigo-500 transition-all duration-300 hover:scale-110 hover:rotate-6"
            >
              <Github className="h-5 w-5" />
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-full bg-secondary hover:bg-indigo-500/10 text-muted-foreground hover:text-indigo-500 transition-all duration-300 hover:scale-110 hover:-rotate-6"
            >
              <Linkedin className="h-5 w-5" />
            </a>
            <a
              href={profile.medium}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-full bg-secondary hover:bg-indigo-500/10 text-muted-foreground hover:text-indigo-500 transition-all duration-300 hover:scale-110 hover:rotate-6"
              title="Medium"
            >
              <BookOpenText className="h-5 w-5" />
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="p-3 rounded-full bg-secondary hover:bg-indigo-500/10 text-muted-foreground hover:text-indigo-500 transition-all duration-300 hover:scale-110 hover:rotate-6"
            >
              <Mail className="h-5 w-5" />
            </a>
          </div>

          {/* Tech Stack Badges */}
          <div ref={techStackRef} className="flex flex-wrap items-center justify-center gap-3">
            {hero.stack.map((tech) => (
              <span
                key={tech}
                className="px-4 py-2 text-xs font-medium bg-secondary/50 text-muted-foreground rounded-full border border-border/50 hover:border-indigo-500/50 hover:text-indigo-500 hover:bg-indigo-500/10 transition-all duration-300 hover:scale-105 cursor-default"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <span className="text-xs text-muted-foreground">Scroll to explore</span>
        <div className="w-6 h-10 rounded-full border-2 border-muted-foreground/30 flex justify-center pt-2">
          <div className="w-1.5 h-3 bg-indigo-500 rounded-full animate-bounce" />
        </div>
      </div>
    </section>
  );
}
