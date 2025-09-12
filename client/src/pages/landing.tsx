import { useState } from 'react';
import { Brain, Rocket, Play, MessageCircle, History, UserCog } from 'lucide-react';
import ParticleBackground from '@/components/ParticleBackground';
import AuthModal from '@/components/AuthModal';

export default function Landing() {
  const [showAuthModal, setShowAuthModal] = useState(false);

  return (
    <div className="min-h-screen gradient-bg">
      <ParticleBackground />
      
      {/* Header */}
      <header className="glass-effect border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center">
                <Brain className="text-white w-5 h-5" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                StudyMate
              </span>
            </div>
            
            <nav className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
                Features
              </a>
              <a href="#about" className="text-muted-foreground hover:text-foreground transition-colors">
                About
              </a>
              <a href="#contact" className="text-muted-foreground hover:text-foreground transition-colors">
                Contact
              </a>
            </nav>
            
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-login"
              >
                Login
              </button>
              <button 
                onClick={() => setShowAuthModal(true)}
                className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-medium glow-hover transition-all duration-300"
                data-testid="button-signup"
              >
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <div className="absolute inset-0 -z-10 opacity-20">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 animate-pulse"></div>
          </div>
          
          <div className="mb-8 animate-float">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center shadow-2xl animate-glow-pulse">
              <Brain className="text-white w-12 h-12" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent leading-tight">
            Focus. Learn. Grow.
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            Your AI-powered learning companion that helps you overcome procrastination, 
            improve focus, and accelerate your learning journey.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button 
              onClick={() => setShowAuthModal(true)}
              className="px-8 py-4 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-semibold text-lg glow-hover transition-all duration-300 shadow-2xl flex items-center"
              data-testid="button-start-learning"
            >
              <Rocket className="mr-2 w-5 h-5" />
              Start Learning
            </button>
            <button className="px-8 py-4 border border-border text-foreground rounded-xl font-semibold text-lg hover:bg-card transition-all duration-300 flex items-center">
              <Play className="mr-2 w-5 h-5" />
              Watch Demo
            </button>
          </div>
        </div>
      </main>
      
      {/* Features Preview */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Powerful AI Features
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass-effect p-8 rounded-xl glow-hover animate-fade-in">
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                <MessageCircle className="text-white w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Smart Chat Interface</h3>
              <p className="text-muted-foreground">Engage with your AI tutor through natural conversations with instant responses and personalized guidance.</p>
            </div>
            
            <div className="glass-effect p-8 rounded-xl glow-hover animate-fade-in" style={{animationDelay: '0.1s'}}>
              <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                <History className="text-white w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Learning History</h3>
              <p className="text-muted-foreground">Track your progress with saved conversations, searchable by topic and easily accessible anytime.</p>
            </div>
            
            <div className="glass-effect p-8 rounded-xl glow-hover animate-fade-in" style={{animationDelay: '0.2s'}}>
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                <UserCog className="text-white w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Personalized Experience</h3>
              <p className="text-muted-foreground">Customize AI tone, set learning goals, and track your daily study streaks for motivation.</p>
            </div>
          </div>
        </div>
      </section>

      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}
    </div>
  );
}
