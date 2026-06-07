import { portfolioContent } from '@/data/portfolioContent';
import { Code2, Trophy } from 'lucide-react';

export default function Hackathons() {
  const { hackathons } = portfolioContent;

  return (
    <section id="hackathons" className="relative py-24 md:py-32 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-sm font-medium text-indigo-500 tracking-widest uppercase mb-4">
            Hackathons & Competitions
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Fast Builds, <span className="text-gradient">Real Constraints</span>
          </h2>
          <p className="max-w-2xl mx-auto text-muted-foreground">
            Short-cycle builds across computer vision, SaaS infrastructure, India-focused AI, and desktop GenAI products.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {hackathons.map((hackathon) => (
            <div
              key={hackathon.name}
              className="group p-6 rounded-2xl bg-card border border-border/50 hover:border-indigo-500/50 transition-all duration-500 card-hover"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <Trophy className="h-6 w-6 text-indigo-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{hackathon.organizer}</p>
                  <h3 className="text-lg font-bold mb-2 group-hover:text-indigo-500 transition-colors">
                    {hackathon.name}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{hackathon.line}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    {hackathon.stack.map((item) => (
                      <span key={item} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full bg-secondary text-muted-foreground">
                        <Code2 className="h-3 w-3" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
