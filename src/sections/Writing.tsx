import { portfolioContent } from '@/data/portfolioContent';
import { BookOpenText, ExternalLink, PenLine } from 'lucide-react';

export default function Writing() {
  const { writing } = portfolioContent;

  return (
    <section id="writing" className="relative py-24 md:py-32 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-sm font-medium text-indigo-500 tracking-widest uppercase mb-4">
            Writing / Thought Leadership
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Technical <span className="text-gradient">Articles</span>
          </h2>
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <BookOpenText className="h-5 w-5" />
            <a
              href={writing.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-indigo-500 transition-colors"
            >
              {writing.platform} profile
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {writing.articles.map((article) => (
            <article
              key={article.title}
              className="group rounded-2xl bg-card border border-border/50 p-6 hover:border-indigo-500/50 transition-all duration-500 card-hover"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <PenLine className="h-6 w-6 text-indigo-500" />
                </div>
                <div>
                  <span className="inline-flex rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-500 border border-indigo-500/20 mb-4">
                    {article.tag}
                  </span>
                  <h3 className="text-xl font-bold mb-3 group-hover:text-indigo-500 transition-colors">
                    {article.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                    {article.summary}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-sm font-medium text-muted-foreground">{article.publication}</p>
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-500 hover:text-indigo-400 transition-colors"
                    >
                      Read on Medium
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
