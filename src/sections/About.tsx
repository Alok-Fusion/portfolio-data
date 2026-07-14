import TiltCard from '@/components/TiltCard';
import { portfolioContent } from '@/data/portfolioContent';
import { BriefcaseBusiness, FileText, Rocket } from 'lucide-react';

const proofIcons = [FileText, BriefcaseBusiness, Rocket];

export default function About() {
  const { about } = portfolioContent;

  return (
    <section id="about" className="relative py-24 md:py-32 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 lg:gap-12 items-start">
          <div>
            <p className="text-sm font-medium text-indigo-500 tracking-widest uppercase mb-4">
              {about.eyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
              {about.title}
            </h2>
            <div className="space-y-4">
              {about.body.map((paragraph, index) => (
                <p key={index} className="text-base md:text-lg text-muted-foreground leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Quick Facts */}
            <div className="flex flex-wrap gap-2 mt-6">
              {about.quickFacts.map((fact) => (
                <span
                  key={fact}
                  className="px-3 py-1.5 text-xs font-medium bg-indigo-500/10 text-indigo-400 rounded-full border border-indigo-500/20"
                >
                  {fact}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {about.proofPoints.map((item, index) => {
              const Icon = proofIcons[index];

              return (
                <TiltCard key={item.label} className="rounded-2xl" tiltMaxAngle={8} scale={1.02}>
                  <div className="p-6 rounded-2xl bg-card border border-border/50 hover:border-indigo-500/50 transition-all duration-500 card-hover">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                        <Icon className="h-6 w-6 text-indigo-500" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-foreground">{item.value}</p>
                        <p className="text-sm text-muted-foreground">{item.label}</p>
                      </div>
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
