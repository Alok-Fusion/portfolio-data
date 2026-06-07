import { Button } from '@/components/ui/button';
import { portfolioContent } from '@/data/portfolioContent';
import { ExternalLink, FileText, Network, ShieldCheck } from 'lucide-react';

export default function Research() {
  const { research } = portfolioContent;

  return (
    <section id="research" className="relative py-24 md:py-32 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-sm font-medium text-indigo-500 tracking-widest uppercase mb-4">
            Research & Publication
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Published <span className="text-gradient">AI Research</span>
          </h2>
          <p className="max-w-2xl mx-auto text-muted-foreground">
            The paper is the portfolio's strongest proof point: Legal-BERT for context, GNNs for structure, and explainable risk scoring as the outcome.
          </p>
        </div>

        <div className="rounded-2xl bg-card border border-border/50 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-[0.7fr_1.3fr]">
            <div className="p-8 md:p-10 bg-secondary/40 border-b lg:border-b-0 lg:border-r border-border/50">
              <div className="w-14 h-14 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-6">
                <FileText className="h-7 w-7 text-indigo-500" />
              </div>
              <p className="text-sm text-muted-foreground mb-2">{research.journal}</p>
              <h3 className="text-2xl font-bold mb-4">{research.title}</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>{research.volume}, {research.year}</p>
                <p>DOI: {research.doi}</p>
              </div>
              <Button asChild className="mt-6 rounded-full bg-indigo-500 hover:bg-indigo-600">
                <a href={`https://doi.org/${research.doi}`} target="_blank" rel="noopener noreferrer">
                  Open DOI
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>

            <div className="p-8 md:p-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                <div className="p-4 rounded-xl bg-secondary/50 border border-border/50">
                  <Network className="h-5 w-5 text-indigo-500 mb-3" />
                  <p className="text-sm font-semibold">Legal-BERT + GNN</p>
                  <p className="text-xs text-muted-foreground mt-1">Language context plus clause dependency modeling.</p>
                </div>
                <div className="p-4 rounded-xl bg-secondary/50 border border-border/50">
                  <ShieldCheck className="h-5 w-5 text-indigo-500 mb-3" />
                  <p className="text-sm font-semibold">Explainable Risk Scoring</p>
                  <p className="text-xs text-muted-foreground mt-1">Clause-level and document-level contract review signals.</p>
                </div>
              </div>

              <div className="space-y-4 text-muted-foreground leading-relaxed">
                {research.summary.map((sentence) => (
                  <p key={sentence}>{sentence}</p>
                ))}
              </div>

              <div className="mt-8 p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500">
                {research.significance}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
