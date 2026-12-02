import { useState, useEffect } from 'react';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';

const navLinks = [
  { name: 'Home', href: '#home' },
  { name: 'About', href: '#about' },
  { name: 'Skills', href: '#skills' },
  { name: 'Projects', href: '#projects' },
  { name: 'Research', href: '#research' },
  { name: 'Experience', href: '#experience' },
  { name: 'Education', href: '#education' },
  { name: 'Hackathons', href: '#hackathons' },
  { name: 'Writing', href: '#writing' },
  { name: 'Contact', href: '#contact' },
];

interface NavigationProps {
  activeView?: 'portfolio' | 'resume';
  onViewChange?: (view: 'portfolio' | 'resume') => void;
}

export default function Navigation({ activeView = 'portfolio', onViewChange }: NavigationProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };

  const switchView = (view: 'portfolio' | 'resume') => {
    onViewChange?.(view);
    setIsMobileMenuOpen(false);
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled
          ? 'bg-background/80 backdrop-blur-xl border-b border-border/50'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              if (activeView === 'resume') {
                switchView('portfolio');
              } else {
                scrollToSection('#home');
              }
            }}
            className="text-xl font-bold text-gradient"
          >
            AK
          </a>

          {/* Desktop Navigation */}
          <div className="hidden xl:flex items-center gap-1">
            {activeView === 'portfolio' && navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors relative group"
              >
                {link.name}
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-indigo-500 transition-all duration-300 group-hover:w-1/2" />
              </a>
            ))}
            <button
              type="button"
              onClick={() => switchView(activeView === 'resume' ? 'portfolio' : 'resume')}
              className={`ml-2 px-4 py-2 text-sm font-semibold rounded-full transition-all ${
                activeView === 'resume'
                  ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                  : 'bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white'
              }`}
            >
              {activeView === 'resume' ? 'Portfolio' : 'Resume'}
            </button>
          </div>

          {/* Theme Toggle & Mobile Menu */}
          <div className="flex items-center gap-2">
            <a
              href="/town/"
              className="whitespace-nowrap px-3 py-1.5 text-sm font-semibold rounded-full border border-indigo-500/40 text-indigo-500 hover:bg-indigo-500 hover:text-white transition-all"
            >
              3D Town ↗
            </a>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="rounded-full hover:bg-indigo-500/10 hover:text-indigo-500 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="xl:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`xl:hidden transition-all duration-300 overflow-hidden ${
          isMobileMenuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-4 py-4 bg-background/95 backdrop-blur-xl border-b border-border/50 space-y-2">
          {navLinks.map((link) => (
            activeView === 'portfolio' && (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="block px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-indigo-500/10 rounded-lg transition-all"
              >
                {link.name}
              </a>
            )
          ))}
          <button
            type="button"
            onClick={() => switchView(activeView === 'resume' ? 'portfolio' : 'resume')}
            className="block w-full px-4 py-3 text-left text-sm font-semibold text-indigo-500 hover:text-foreground hover:bg-indigo-500/10 rounded-lg transition-all"
          >
            {activeView === 'resume' ? 'Portfolio' : 'Resume'}
          </button>
        </div>
      </div>
    </nav>
  );
}
