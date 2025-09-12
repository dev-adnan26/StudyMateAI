import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, User, Brain, Palette, Target } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/components/ui/theme-provider';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';
import type { User as UserType } from '@shared/schema';

interface SettingsModalProps {
  onClose: () => void;
}

const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'History', 'English', 'Computer Science', 'Psychology', 'Economics'];

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [preferences, setPreferences] = useState({
    aiTone: user?.aiTone || 'friendly',
    dailyGoalMinutes: user?.dailyGoalMinutes || 120,
    detailedExplanations: user?.detailedExplanations ?? true,
    studyReminders: user?.studyReminders ?? true,
    darkMode: user?.darkMode ?? true,
    animations: user?.animations ?? true,
  });

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const updatePreferencesMutation = useMutation({
    mutationFn: async (newPreferences: Partial<UserType>) => {
      return apiRequest('PATCH', '/api/user/preferences', newPreferences);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({
        title: "Settings Updated",
        description: "Your preferences have been saved successfully.",
      });
      onClose();
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveSettings = () => {
    updatePreferencesMutation.mutate(preferences);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const getUserInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user?.email) {
      return user.email.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getUserName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user?.firstName) {
      return user.firstName;
    }
    if (user?.email) {
      return user.email.split('@')[0];
    }
    return 'User';
  };

  const toggleSubject = (subject: string) => {
    setSelectedSubjects(prev => 
      prev.includes(subject) 
        ? prev.filter(s => s !== subject)
        : [...prev, subject]
    );
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
      data-testid="modal-settings"
    >
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Settings</h2>
            <button 
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-close-settings"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="space-y-8">
            {/* Profile Section */}
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <User className="mr-2 w-5 h-5 text-primary" />
                Profile
              </h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center">
                    <span className="text-white text-xl font-bold">
                      {getUserInitials()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{getUserName()}</p>
                    <p className="text-sm text-muted-foreground">{user?.email}</p>
                    <div className="flex items-center text-sm text-muted-foreground mt-1">
                      <span className="text-accent mr-1">🔥</span>
                      <span>{user?.studyStreak || 0} day study streak</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* AI Preferences */}
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Brain className="mr-2 w-5 h-5 text-accent" />
                AI Preferences
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">AI Response Tone</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['friendly', 'professional', 'casual'].map((tone) => (
                      <button
                        key={tone}
                        onClick={() => setPreferences(prev => ({ ...prev, aiTone: tone as any }))}
                        className={`px-4 py-3 rounded-lg font-medium text-sm transition-colors ${
                          preferences.aiTone === tone
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                        }`}
                        data-testid={`tone-${tone}`}
                      >
                        {tone.charAt(0).toUpperCase() + tone.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Detailed Explanations</p>
                    <p className="text-sm text-muted-foreground">Get comprehensive answers with examples</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={preferences.detailedExplanations}
                      onChange={(e) => setPreferences(prev => ({ ...prev, detailedExplanations: e.target.checked }))}
                      data-testid="toggle-detailed-explanations"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Study Reminders</p>
                    <p className="text-sm text-muted-foreground">Get notified to continue learning</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={preferences.studyReminders}
                      onChange={(e) => setPreferences(prev => ({ ...prev, studyReminders: e.target.checked }))}
                      data-testid="toggle-study-reminders"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>
            </div>
            
            {/* Appearance */}
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Palette className="mr-2 w-5 h-5 text-primary" />
                Appearance
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Dark Mode</p>
                    <p className="text-sm text-muted-foreground">Use dark theme for better focus</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={theme === 'dark'}
                      onChange={(e) => {
                        const newTheme = e.target.checked ? 'dark' : 'light';
                        setTheme(newTheme);
                        setPreferences(prev => ({ ...prev, darkMode: e.target.checked }));
                      }}
                      data-testid="toggle-dark-mode"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Animations</p>
                    <p className="text-sm text-muted-foreground">Enable smooth transitions and effects</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={preferences.animations}
                      onChange={(e) => setPreferences(prev => ({ ...prev, animations: e.target.checked }))}
                      data-testid="toggle-animations"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>
            </div>
            
            {/* Learning Goals */}
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Target className="mr-2 w-5 h-5 text-accent" />
                Learning Goals
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Daily Study Goal</label>
                  <select 
                    value={preferences.dailyGoalMinutes}
                    onChange={(e) => setPreferences(prev => ({ ...prev, dailyGoalMinutes: parseInt(e.target.value) }))}
                    className="w-full bg-input border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
                    data-testid="select-daily-goal"
                  >
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={120}>2 hours</option>
                    <option value={180}>3 hours</option>
                    <option value={240}>4+ hours</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Focus Areas</label>
                  <div className="flex flex-wrap gap-2">
                    {subjects.map((subject) => (
                      <button
                        key={subject}
                        onClick={() => toggleSubject(subject)}
                        className={`px-3 py-1 rounded-full text-sm transition-colors ${
                          selectedSubjects.includes(subject)
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                        }`}
                        data-testid={`subject-${subject.toLowerCase().replace(' ', '-')}`}
                      >
                        {subject}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between mt-8 pt-8 border-t border-border">
            <button className="px-4 py-2 text-destructive hover:text-destructive/80 font-medium">
              Delete Account
            </button>
            <div className="flex space-x-3">
              <button 
                onClick={onClose}
                className="px-6 py-2 border border-border text-foreground rounded-lg font-medium hover:bg-muted transition-colors"
                data-testid="button-cancel"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveSettings}
                disabled={updatePreferencesMutation.isPending}
                className="px-6 py-2 bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground rounded-lg font-medium transition-colors"
                data-testid="button-save"
              >
                {updatePreferencesMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
