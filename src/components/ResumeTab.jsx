/*
Required packages:
npm install framer-motion lucide-react
Tailwind CSS must already be configured in the React project.
*/

import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Briefcase,
  Code2,
  Database,
  Download,
  ExternalLink,
  FileText,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Network,
  PenLine,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';

const profile = {
  name: 'Alok Kushwaha',
  title: 'NLP & ML Engineer / Published Researcher / MSc Data Science',
  location: 'Mumbai, India',
  email: 'kushwahaalok025@gmail.com',
  github: 'https://github.com/Alok-Fusion',
  linkedin: 'https://linkedin.com/in/akushwaha-j',
  portfolio: 'https://portfolio-data-omega.vercel.app',
  medium: 'https://medium.com/@alokk9833',
};

const skillGroups = [
  {
    title: 'NLP & LLMs',
    icon: Sparkles,
    skills: [
      'Legal-BERT', 'BERT fine-tuning', 'Transformers', 'HuggingFace',
      'LangChain', 'LangGraph', 'embeddings', 'RAG pipelines',
      'vector databases (FAISS, Chroma, Pinecone)', 'GNNs', 'NLP preprocessing',
    ],
  },
  {
    title: 'ML / DL',
    icon: Code2,
    skills: [
      'Python (advanced)', 'PyTorch', 'TensorFlow', 'Scikit-Learn',
      'Pandas', 'NumPy', 'CNNs', 'GNNs', 'DeepLabV3+', 'Grad-CAM',
      'PCA / t-SNE', 'SHAP', 'full deep learning stack',
    ],
  },
  {
    title: 'Model Dev',
    icon: Network,
    skills: [
      'Data preprocessing', 'feature engineering', 'dataset preparation',
      'model training', 'cross-validation', 'experiment execution',
      'metrics-based evaluation', 'error analysis', 'inference pipelines',
    ],
  },
  {
    title: 'Engineering',
    icon: Database,
    skills: [
      'REST APIs (FastAPI, Flask)', 'Docker', 'Git', 'MongoDB', 'PostgreSQL',
      'SQLite', 'Prisma', 'Node.js', 'Next.js', 'TypeScript',
      'clean modular code', 'production deployment',
    ],
  },
  {
    title: 'Cloud',
    icon: Award,
    skills: [
      'AWS (Cloud Practitioner certified)', 'Azure (ADF + Azure ML certified)',
      'Vercel', 'Render', 'GitHub Actions',
    ],
  },
  {
    title: 'GenAI',
    icon: Sparkles,
    skills: [
      'Gemini API', 'Groq LLM', 'OpenAI API', 'Anthropic API', 'LangGraph',
      'Prompt Engineering', 'Agentic Pipelines', 'multi-agent orchestration',
      'RAG system design', 'SHAP explainability',
    ],
  },
];

const experience = [
  {
    role: 'GenAI & ML Intern',
    company: 'Innomatics Research Labs',
    bullets: [
      'Developed and evaluated generative AI pipelines using LLMs and prompt engineering techniques.',
      'Built and fine-tuned ML models for classification and regression tasks across structured datasets.',
      'Researched and prototyped applied NLP solutions using HuggingFace Transformers.',
    ],
  },
  {
    role: 'AI Model Trainer',
    company: 'Outlier.ai',
    bullets: [
      'Evaluated LLM-generated responses for accuracy, coherence, and reasoning quality as part of RLHF-style feedback loops.',
      'Authored high-quality prompt-response pairs to improve model instruction-following and factual reliability.',
      'Benchmarked outputs across multiple model variants to surface systematic failure modes.',
    ],
  },
  {
    role: 'Software Developer Intern',
    company: 'MGrid Technologies',
    bullets: [
      'Built and maintained full-stack web features using JavaScript, REST APIs, and relational databases.',
      'Collaborated on backend service development and API integration for production systems.',
    ],
  },
];

const education = [
  {
    degree: 'MSc Data Science',
    school: 'SIES College of Arts, Science and Commerce, Mumbai',
    meta: '2024 - 2026 / CGPA: 8.57',
    relevant: 'NLP, Deep Learning, Graph Neural Networks, Statistical ML, Big Data Systems',
  },
  {
    degree: 'BSc Information Technology',
    school: 'SIES College of Arts, Science and Commerce, Mumbai',
    meta: '2021 - 2024 / CGPA: 9.03',
    relevant: 'Data Structures, DBMS, OOP, Web Development, Computer Networks',
  },
];

const projects = [
  {
    title: 'ClauseWise',
    tagline: 'Legal contract risk analysis / Legal-BERT + GNN',
    description:
      'Classifies risky clauses using Legal-BERT and models inter-clause relationships via GNN. Produces explainable contract-level risk scores for legal review.',
    stack: ['Python', 'Legal-BERT', 'GNN', 'PyTorch', 'HuggingFace'],
    highlight: 'Peer-reviewed publication / INDJCST 2026',
    url: profile.github,
  },
  {
    title: 'SureVision AI',
    tagline: 'Enterprise decision intelligence platform',
    description:
      'Multi-module AI platform with Stakeholder Dissent Tracker, pitch demo widget, and Gemini-powered reasoning layer. Built as a full-stack deployed product.',
    stack: ['Next.js', 'Node.js', 'MongoDB', 'Gemini API', 'React'],
    highlight: 'Full-stack deployed product',
    url: profile.github,
  },
  {
    title: 'SHL Assessment Recommender',
    tagline: 'RAG-based psychometric assessment API',
    description:
      'Recommends SHL assessments from natural language job descriptions using FAISS vector search and Gemini. Deployed as a live API on Render.',
    stack: ['FastAPI', 'Gemini', 'FAISS', 'Python', 'Render'],
    highlight: 'Live deployed API on Render',
    url: profile.github,
  },
  {
    title: 'Graph Finance Risk Engine',
    tagline: 'GNN-based financial risk modeling',
    description:
      'Models financial entities as graph nodes to identify systemic risk and fraud signals. Applies graph reasoning to financial network behavior.',
    stack: ['Python', 'PyTorch Geometric', 'GNN', 'NetworkX'],
    highlight: 'Novel graph ML application to finance',
    url: profile.github,
  },
  {
    title: 'Schedulix',
    tagline: 'Appointment booking system / Hackathon build',
    description:
      'Full-stack booking system with slot concurrency control, JWT auth, RBAC, and Gmail SMTP notifications. Built and deployed under hackathon constraints.',
    stack: ['Node.js', 'Express', 'MongoDB', 'JWT', 'Nodemailer'],
    highlight: 'Built and deployed in 24 hours / Odoo VIT',
    url: profile.github,
  },
  {
    title: 'Hawkathon Segmentation',
    tagline: 'Offroad semantic segmentation / Duality AI',
    description:
      'DeepLabV3+ pipeline with ResNet-50 for terrain classification in drone imagery. Targeted mIoU >= 0.60 for offroad scene understanding.',
    stack: ['Python', 'PyTorch', 'DeepLabV3+', 'SegFormer'],
    highlight: 'Hawkathon 2026 / Duality AI',
    url: profile.github,
  },
];

const articles = [
  {
    tag: 'NLP · Research',
    title: 'Contracts are networks, not lists — I built an AI that finally gets that',
    summary: 'The engineering story behind ClauseWise — why graph modeling beats flat clause lists for legal contract risk analysis.',
    publication: 'AI in Plain English',
    url: 'https://medium.com/ai-in-plain-english/contracts-are-networks-not-lists-i-built-an-ai-that-finally-gets-that-3e1a9d83ff60',
  },
  {
    tag: 'AI Safety',
    title: 'AI cannibalism: when artificial intelligence feeds on itself',
    summary: 'A deep-dive into model collapse — the feedback loop that silently degrades AI quality across generations of models.',
    publication: 'Medium',
    url: 'https://medium.com/@alokk9833/ai-cannibalism-when-artificial-intelligence-feeds-on-itself-ccb73196c3bf',
  },
  {
    tag: 'RAG · LLMs',
    title: "RAG: the intelligence layer that will redefine AI's future",
    summary: 'Why retrieval-augmented generation is becoming the backbone of trustworthy, grounded enterprise AI.',
    publication: 'AI in Plain English',
    url: 'https://medium.com/ai-in-plain-english/rag-future-ai-2025-e94223ed3c34',
  },
  {
    tag: 'Quantum Computing',
    title: '2026: the year quantum computing changes everything',
    summary: 'Why 2026 marks the commercial inflection point for quantum computing in finance, pharma, and AI infrastructure.',
    publication: 'AI in Plain English',
    url: 'https://medium.com/ai-in-plain-english/2026-the-year-quantum-computing-changes-everything-481ea79f7c52',
  },
];

const hackathons = [
  {
    event: 'Hawkathon 2026 / Duality AI',
    built: 'DeepLabV3+ offroad segmentation pipeline',
    stack: 'PyTorch',
  },
  {
    event: 'Odoo VIT 24-Hour Hackathon',
    built: 'Schedulix appointment booking system',
    stack: 'Node.js + MongoDB',
  },
  {
    event: 'Build for India AI Hackathon / HackCulture',
    built: 'AI solution for India-specific problem statements',
    stack: 'GenAI prototyping',
  },
  {
    event: 'ImpactSure Hackathon',
    built: 'AI OS desktop app',
    stack: 'Electron + Gemini API',
  },
];

const heroLinks = [
  { label: 'GitHub', href: profile.github, icon: Github },
  { label: 'LinkedIn', href: profile.linkedin, icon: Linkedin },
  { label: 'Portfolio', href: profile.portfolio, icon: Globe },
  { label: 'Medium', href: profile.medium, icon: BookOpen },
  { label: 'Email', href: `mailto:${profile.email}`, icon: Mail, mail: true },
];

const fadeUp = {
  hidden: { opacity: 0, y: 34 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  visible: {
    transition: {
      staggerChildren: 0.045,
    },
  },
};

function Section({ id, eyebrow, title, icon: Icon, children }) {
  return (
    <motion.section
      id={id}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.65, ease: 'easeOut' }}
      className="resume-section scroll-mt-24"
    >
      <div className="mb-7 border-l-4 border-indigo-500 pl-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-teal-300">
          <Icon className="h-4 w-4" />
          {eyebrow}
        </div>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-white md:text-4xl">{title}</h2>
      </div>
      {children}
    </motion.section>
  );
}

function LinkPill({ link }) {
  const Icon = link.icon;

  return (
    <a
      href={link.href}
      target={link.mail ? undefined : '_blank'}
      rel={link.mail ? undefined : 'noopener noreferrer'}
      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 shadow-[0_0_0_1px_rgba(255,255,255,0.02)] transition hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white"
    >
      <Icon className="h-4 w-4 text-teal-300" />
      {link.label}
    </a>
  );
}

function SkillPill({ skill }) {
  return (
    <motion.span
      variants={fadeUp}
      className="rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1.5 text-sm font-medium text-indigo-100"
    >
      {skill}
    </motion.span>
  );
}

function TimelineItem({ title, subtitle, meta, bullets, latest }) {
  return (
    <div className="relative pl-9">
      <span
        className={`absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-[#0F1117] bg-indigo-400 shadow-[0_0_0_4px_rgba(99,102,241,0.18)] ${
          latest ? 'animate-pulse' : ''
        }`}
      />
      <div className="resume-card rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] transition hover:scale-[1.01] hover:border-indigo-400/50 hover:shadow-[0_0_34px_rgba(99,102,241,0.22)]">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        <p className="mt-1 text-sm font-medium text-teal-200">{subtitle}</p>
        {meta && <p className="mt-1 text-sm text-slate-400">{meta}</p>}
        {bullets && (
          <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-300">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-teal-300" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ProjectCard({ project }) {
  return (
    <motion.article
      variants={fadeUp}
      whileHover={{ scale: 1.02 }}
      className="resume-card group rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.2)] transition hover:border-indigo-400/50 hover:shadow-[0_0_38px_rgba(99,102,241,0.24)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-white">{project.title}</h3>
          <p className="mt-1 text-sm font-semibold text-teal-200">{project.tagline}</p>
        </div>
        <Rocket className="h-5 w-5 flex-none text-indigo-300" />
      </div>
      <p className="mt-4 text-sm leading-6 text-slate-300">{project.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {project.stack.map((item) => (
          <span key={item} className="rounded-full bg-slate-950/60 px-2.5 py-1 text-xs font-semibold text-slate-200">
            {item}
          </span>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-indigo-200">{project.highlight}</p>
        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-bold text-teal-300 transition hover:text-teal-100"
        >
          GitHub
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </motion.article>
  );
}

function ArticleCard({ article }) {
  return (
    <motion.article
      variants={fadeUp}
      whileHover={{ scale: 1.02 }}
      className="resume-card rounded-2xl border border-white/10 bg-white/[0.045] p-5 transition hover:border-teal-300/50 hover:shadow-[0_0_34px_rgba(20,184,166,0.22)]"
    >
      <span className="rounded-full bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-200">{article.tag}</span>
      <h3 className="mt-4 text-lg font-black text-white">{article.title}</h3>
      <p className="mt-3 text-sm leading-6 text-slate-300">{article.summary}</p>
      <p className="mt-4 text-sm font-semibold text-slate-400">{article.publication}</p>
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-indigo-300 transition hover:text-indigo-100"
      >
        Read on Medium
        <ExternalLink className="h-4 w-4" />
      </a>
    </motion.article>
  );
}

export default function ResumeTab() {
  return (
    <div className="resume-tab min-h-screen scroll-smooth bg-[#0F1117] text-slate-200">
      <style>{`
        .resume-tab {
          scroll-behavior: smooth;
        }

        .resume-divider {
          background-size: 200% 100%;
          animation: resumeGradient 5s linear infinite;
        }

        @keyframes resumeGradient {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }

        @media print {
          body {
            background: #ffffff !important;
          }

          .resume-tab {
            background: #ffffff !important;
            color: #111827 !important;
            min-height: auto !important;
          }

          .resume-tab * {
            animation: none !important;
            transition: none !important;
            box-shadow: none !important;
          }

          .resume-no-print {
            display: none !important;
          }

          .resume-card,
          .resume-section,
          .resume-print-panel {
            background: #ffffff !important;
            border-color: #d1d5db !important;
            color: #111827 !important;
            break-inside: avoid;
          }

          .resume-tab h1,
          .resume-tab h2,
          .resume-tab h3,
          .resume-tab p,
          .resume-tab li,
          .resume-tab span,
          .resume-tab a {
            color: #111827 !important;
          }

          .resume-tab a {
            text-decoration: none !important;
          }

          .resume-tab section {
            margin-bottom: 28px !important;
          }
        }
      `}</style>

      <motion.button
        type="button"
        onClick={() => window.print()}
        initial={{ opacity: 0, scale: 0.72, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        whileHover={{ scale: 1.06 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="resume-no-print fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full bg-indigo-500 px-5 py-3 text-sm font-black text-white shadow-[0_18px_45px_rgba(99,102,241,0.42)] transition hover:bg-indigo-400"
      >
        <Download className="h-4 w-4" />
        Download Resume
      </motion.button>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 py-10 md:px-8 md:py-14">
        <motion.header
          initial={{ opacity: 0, y: 34 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="resume-print-panel overflow-hidden rounded-[1.5rem] border border-white/10 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-indigo-500/10 p-7 shadow-[0_30px_90px_rgba(0,0,0,0.28)] md:p-10"
        >
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-sm font-bold text-teal-200">
                <MapPin className="h-4 w-4" />
                {profile.location}
              </div>
              <h1 className="bg-gradient-to-r from-white via-indigo-200 to-teal-200 bg-clip-text text-5xl font-black tracking-tight text-transparent md:text-7xl">
                {profile.name}
              </h1>
              <p className="mt-4 max-w-3xl text-lg font-semibold text-slate-300 md:text-2xl">{profile.title}</p>
            </div>

            <div className="flex flex-wrap gap-3 lg:max-w-sm lg:justify-end">
              {heroLinks.map((link) => (
                <LinkPill key={link.label} link={link} />
              ))}
            </div>
          </div>

          <div className="resume-divider mt-8 h-px w-full bg-gradient-to-r from-indigo-500 via-teal-300 to-indigo-500" />
        </motion.header>

        <Section id="skills" eyebrow="Skills" title="AI Systems Toolkit" icon={Code2}>
          <div className="grid gap-5 md:grid-cols-2">
            {skillGroups.map((group) => {
              const Icon = group.icon;

              return (
                <motion.div
                  key={group.title}
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  className="resume-card rounded-2xl border border-white/10 bg-white/[0.045] p-5"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-500/10 p-2 text-indigo-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-black text-white">{group.title}</h3>
                  </div>
                  <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="flex flex-wrap gap-2">
                    {group.skills.map((skill) => (
                      <SkillPill key={skill} skill={skill} />
                    ))}
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </Section>

        <Section id="experience" eyebrow="Experience" title="Applied AI Experience" icon={Briefcase}>
          <div className="relative space-y-6 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-gradient-to-b before:from-indigo-400 before:to-teal-300">
            {experience.map((item, index) => (
              <TimelineItem key={item.company} title={item.role} subtitle={item.company} bullets={item.bullets} latest={index === 0} />
            ))}
          </div>
        </Section>

        <Section id="education" eyebrow="Education" title="Academic Foundation" icon={GraduationCap}>
          <div className="relative space-y-6 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-gradient-to-b before:from-indigo-400 before:to-teal-300">
            {education.map((item, index) => (
              <TimelineItem
                key={item.degree}
                title={item.degree}
                subtitle={item.school}
                meta={`${item.meta} / Relevant: ${item.relevant}`}
                latest={index === 0}
              />
            ))}
          </div>
        </Section>

        <Section id="research" eyebrow="Research & Publication" title="Published Legal AI Research" icon={FileText}>
          <motion.article
            variants={fadeUp}
            whileHover={{ scale: 1.01 }}
            className="resume-card rounded-[1.5rem] border border-emerald-300/30 bg-gradient-to-br from-emerald-400/10 via-white/[0.045] to-indigo-500/10 p-6 shadow-[0_0_45px_rgba(16,185,129,0.14)] md:p-8"
          >
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1 text-sm font-black text-emerald-200">
                  <ShieldCheck className="h-4 w-4" />
                  Published
                </span>
                <h3 className="mt-5 max-w-4xl text-2xl font-black text-white md:text-3xl">
                  Legal Contract Risk Analysis Using Legal-BERT and Graph Neural Networks
                </h3>
              </div>
              <Network className="h-10 w-10 flex-none text-teal-200" />
            </div>

            <div className="mt-5 grid gap-3 text-sm text-slate-300 md:grid-cols-2">
              <p>Journal: Indian Journal of Computer Science and Technology (INDJCST)</p>
              <p>Volume: 5 / Issue 1 / 2026</p>
              <p>DOI: 10.59256/indjcst.20260501041</p>
              <p>Co-author: Dr. Mohammed Abuzar A. (HOD, Data Science)</p>
            </div>

            <p className="mt-6 text-base leading-7 text-slate-300">
              Proposes a hybrid NLP + GNN system that classifies risky clauses in legal contracts using Legal-BERT for
              contextual clause understanding and a Graph Neural Network to model inter-clause dependencies. The system
              enables automated, explainable contract risk scoring at scale.
            </p>

            <p className="mt-5 rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-4 text-sm font-bold leading-6 text-indigo-100">
              One of the first systems to combine transformer-based legal NLP with graph-structural reasoning for contract risk.
            </p>
          </motion.article>
        </Section>

        <Section id="projects" eyebrow="Projects" title="Selected Systems" icon={Rocket}>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="grid gap-5 lg:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.title} project={project} />
            ))}
          </motion.div>
        </Section>

        <Section id="hackathons" eyebrow="Hackathons & Competitions" title="Fast Builds Under Pressure" icon={Trophy}>
          <div className="grid gap-4 md:grid-cols-2">
            {hackathons.map((item, index) => (
              <motion.div
                key={item.event}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="resume-card rounded-2xl border border-white/10 bg-white/[0.045] p-5"
              >
                <div className="flex gap-4">
                  <Trophy className="h-6 w-6 flex-none text-indigo-300" />
                  <div>
                    <h3 className="font-black text-white">{item.event}</h3>
                    <p className="mt-2 text-sm text-slate-300">{item.built}</p>
                    <p className="mt-2 text-sm font-bold text-teal-200">{item.stack}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </Section>

        <Section id="writing" eyebrow="Writing & Thought Leadership" title="Technical Articles" icon={PenLine}>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="grid gap-5 lg:grid-cols-2">
            {articles.map((article) => (
              <ArticleCard key={article.title} article={article} />
            ))}
          </motion.div>
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
          >
            <a
              href="https://medium.com/@alokk9833"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-bold text-slate-200 transition hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white"
            >
              <BookOpen className="h-4 w-4 text-teal-300" />
              Medium Profile
            </a>
            <span className="text-sm text-slate-400">Published in AI in Plain English · 3.5M monthly readers</span>
          </motion.div>
        </Section>

        <Section id="contact" eyebrow="Contact" title="Let's Build Something That Matters" icon={Mail}>
          <div className="resume-print-panel rounded-[1.5rem] border border-white/10 bg-gradient-to-br from-indigo-500/10 via-white/[0.045] to-teal-400/10 p-7 text-center md:p-10">
            <p className="mx-auto max-w-2xl text-lg font-semibold leading-8 text-slate-200">
              Open to applied ML, NLP engineering, and GenAI roles. Let's build something that matters.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {heroLinks.map((link) => (
                <LinkPill key={`contact-${link.label}`} link={link} />
              ))}
            </div>
          </div>
        </Section>
      </main>
    </div>
  );
}
