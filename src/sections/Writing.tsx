import { portfolioContent } from '@/data/portfolioContent';
import { BookOpenText, PenLine } from 'lucide-react';

export default function Writing() {
  const { writing } = portfolioContent;

  return (
    <section id="writing" className="relative py-24 md:py-32 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-card border border-border/50 p-8 md:p-10">
          <div className="flex flex-col md:flex-row gap-6 md:items-start">
            <div className="w-14 h-14 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
              <PenLine className="h-7 w-7 text-indigo-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-indigo-500 tracking-widest uppercase mb-3">
                Writing / Thought Leadership
              </p>
              <div className="flex items-center gap-2 mb-4">
                <BookOpenText className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{writing.platform}</p>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">{writing.title}</h2>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                {writing.teaser}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
