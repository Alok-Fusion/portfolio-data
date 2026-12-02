import TiltCard from '@/components/TiltCard';
import { Button } from '@/components/ui/button';
import { portfolioContent } from '@/data/portfolioContent';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BarChart3, ExternalLink, Filter, Github, Package, Target } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

gsap.registerPlugin(ScrollTrigger);

const projects = portfolioContent.projects;
type ProjectCategory = (typeof projects)[number]['category'];
type Category = 'all' | ProjectCategory;

const categories: { value: Category; label: string; count: number }[] = [
  { value: 'all', label: 'All Projects', count: projects.length },
  // One chip per category, labelled by the first project in that category
  ...projects
    .filter((project, index) => projects.findIndex((item) => item.category === project.category) === index)
    .map((project) => ({
      value: project.category,
      label: project.categoryLabel,
      count: projects.filter((item) => item.category === project.category).length,
    })),
];

export default function Projects() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<Category>('all');

  const filteredProjects = activeCategory === 'all'
    ? projects
    : projects.filter(p => p.category === activeCategory);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Heading animation
      gsap.fromTo(
        headingRef.current,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: headingRef.current,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Filter animation
      gsap.fromTo(
        filterRef.current,
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          delay: 0.2,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: filterRef.current,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Initial cards animation
      const cards = gridRef.current?.querySelectorAll('.project-card');
      if (cards) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 60, rotateX: 10 },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top 80%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Animate cards when filter changes
  useEffect(() => {
    const cards = gridRef.current?.querySelectorAll('.project-card');
    if (cards && cards.length > 0) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 40, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.5,
          stagger: 0.06,
          ease: 'power3.out',
        }
      );
    }
  }, [activeCategory]);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative py-24 md:py-32"
    >
      {/* Section Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div ref={headingRef} className="text-center mb-10">
          <p className="text-sm font-medium text-indigo-500 tracking-widest uppercase mb-4">
            Portfolio
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Shipped <span className="text-gradient">Systems</span>
          </h2>
          <p className="max-w-2xl mx-auto text-muted-foreground">
            {projects.length} projects across published research, GenAI products, RAG APIs, graph ML, OSS tooling, computer vision, multiplayer games, SaaS, and desktop software.
          </p>
        </div>

        {/* Category Filter */}
        <div ref={filterRef} className="flex flex-wrap justify-center gap-2 mb-10">
          <div className="flex items-center gap-2 text-muted-foreground mr-2">
            <Filter className="h-4 w-4" />
            <span className="text-sm">Filter:</span>
          </div>
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${activeCategory === cat.value
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 scale-105'
                : 'bg-secondary text-muted-foreground hover:bg-indigo-500/10 hover:text-indigo-500'
                }`}
            >
              {cat.label}
              <span className={`ml-1.5 text-xs ${activeCategory === cat.value ? 'text-indigo-200' : 'text-muted-foreground'}`}>
                ({cat.count})
              </span>
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 min-h-[400px]"
        >
          {filteredProjects.map((project, index) => (
            <TiltCard
              key={`${project.title}-${index}`}
              className="project-card rounded-2xl"
              tiltMaxAngle={10}
              scale={1.02}
            >
              <div
                className="group relative rounded-2xl overflow-hidden bg-card border border-border/50 hover:border-indigo-500/50 transition-all duration-500 card-hover flex flex-col h-full"
                style={{
                  perspective: '1000px',
                  transformStyle: 'preserve-3d'
                }}
              >
                {/* Image */}
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={project.image}
                    alt={project.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />

                  {/* Category Badge */}
                  <div className={`absolute top-3 left-3 px-2.5 py-1 text-xs font-medium rounded-full bg-gradient-to-r ${project.color} text-white shadow-lg`}>
                    {project.categoryLabel}
                  </div>

                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-indigo-500/90 text-white text-xs font-semibold flex items-center gap-1 shadow-lg">
                    <Target className="h-3 w-3" />
                    {project.metric}
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col">
                  {/* Title */}
                  <div className="mb-2">
                    <h3 className="text-lg font-bold text-foreground group-hover:text-indigo-500 transition-colors line-clamp-1">
                      {project.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {project.tagline}
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-3 flex-1">
                    {project.description.join(' ')}
                  </p>

                  {/* Tech Stack */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {project.tech.slice(0, 4).map((tech, techIndex) => (
                      <span
                        key={techIndex}
                        className="px-2 py-0.5 text-xs font-medium bg-secondary text-muted-foreground rounded-full hover:bg-indigo-500/20 hover:text-indigo-500 transition-colors"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.tech.length > 4 && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-secondary text-muted-foreground rounded-full">
                        +{project.tech.length - 4}
                      </span>
                    )}
                  </div>

                  {/* Highlights */}
                  <ul className="space-y-1 mb-4">
                    <li className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <BarChart3 className="h-3 w-3 text-indigo-500 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-1">{project.highlight}</span>
                    </li>
                  </ul>

                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-auto">
                    {project.github && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full hover:bg-indigo-500/10 hover:text-indigo-500 hover:border-indigo-500/50 transition-all duration-300"
                      >
                        <Github className="h-3.5 w-3.5 mr-1.5" />
                        GitHub
                      </Button>
                    </a>
                    )}
                    {(project as any).demo && (
                      <a
                        href={(project as any).demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1"
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full hover:bg-emerald-500/10 hover:text-emerald-500 hover:border-emerald-500/50 transition-all duration-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                          Live Demo
                        </Button>
                      </a>
                    )}
                    {(project as any).npm && (
                      <a
                        href={(project as any).npm}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-red-500 px-2 transition-colors"
                        >
                          <Package className="h-4 w-4 text-red-500" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>

                {/* Hover Glow Effect */}
                <div className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                  <div
                    className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${project.color} opacity-5`}
                  />
                </div>

                {/* Corner Shine Effect */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-white/10 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none transform rotate-45" />
              </div>
            </TiltCard>
          ))}
        </div>

        {/* View More */}
        <div className="mt-12 text-center">
          <a
            href="https://github.com/Alok-Fusion"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-8 hover:bg-indigo-500/10 hover:text-indigo-500 hover:border-indigo-500/50 transition-all duration-300 hover:scale-105"
            >
              <Github className="h-5 w-5 mr-2" />
              View More on GitHub
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
