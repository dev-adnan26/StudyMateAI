import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Brain, Plus, Search, Settings, Star, Flame, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { Link, useLocation } from 'wouter';
import SettingsModal from './SettingsModal';
import type { Conversation, User } from '@shared/schema';

const subjects = ['All', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'History', 'English', 'Sanskrit', 'French', 'Computer Science', 'Psychology', 'Economics', 'Other'];

export default function Sidebar() {
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [showSettings, setShowSettings] = useState(false);

  const { data: conversations, isLoading: conversationsLoading, error } = useQuery<Conversation[]>({
    queryKey: ['/api/conversations', searchQuery, selectedSubject],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (selectedSubject && selectedSubject !== 'All') params.append('subject', selectedSubject);
      
      const url = `/api/conversations${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url, { credentials: 'include' });
      
      if (!response.ok) {
        throw new Error('Failed to fetch conversations');
      }
      
      return response.json();
    },
    enabled: !!user,
    refetchInterval: false,
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  const createNewChat = async () => {
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: 'New Conversation',
          subject: 'Other',
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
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
        throw new Error('Failed to create conversation');
      }

      const newConversation: Conversation = await response.json();
      navigate(`/chat/${newConversation.id}`);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create new conversation",
        variant: "destructive",
      });
    }
  };

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - messageDate.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return messageDate.toLocaleDateString();
  };

  const getUserInitials = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.email) {
      return user.email.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getUserName = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user.firstName) {
      return user.firstName;
    }
    if (user.email) {
      return user.email.split('@')[0];
    }
    return 'User';
  };

  return (
    <>
      <div className="w-80 bg-card border-r border-border flex flex-col custom-scrollbar">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center">
              <Brain className="text-white w-4 h-4" />
            </div>
            <span className="text-xl font-bold">StudyMate</span>
          </div>
          
          <button 
            onClick={createNewChat}
            className="w-full px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-medium transition-colors flex items-center justify-center"
            data-testid="button-new-chat"
          >
            <Plus className="mr-2 w-4 h-4" />
            New Chat
          </button>
        </div>
        
        {/* Search and Filter */}
        <div className="p-4 border-b border-border">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-sm"
              data-testid="input-search"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            {subjects.slice(0, 4).map((subject) => (
              <button
                key={subject}
                onClick={() => setSelectedSubject(subject)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  selectedSubject === subject
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
                data-testid={`filter-${subject.toLowerCase()}`}
              >
                {subject}
              </button>
            ))}
          </div>
        </div>
        
        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {conversationsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="p-3 rounded-xl bg-muted/50 animate-pulse">
                  <div className="h-4 bg-muted rounded mb-2"></div>
                  <div className="h-3 bg-muted rounded w-3/4 mb-1"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : conversations && conversations.length > 0 ? (
            <div className="space-y-3">
              {conversations.map((conversation: Conversation) => {
                const isActive = location === `/chat/${conversation.id}`;
                return (
                  <Link
                    key={conversation.id}
                    href={`/chat/${conversation.id}`}
                    className={`block p-3 rounded-xl cursor-pointer transition-colors ${
                      isActive 
                        ? 'bg-accent/20 border-l-2 border-primary' 
                        : 'hover:bg-muted'
                    }`}
                    data-testid={`conversation-${conversation.id}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-sm truncate flex-1 mr-2">
                        {conversation.title}
                      </h4>
                      {conversation.isStarred && (
                        <Star className="text-accent w-3 h-3 fill-current" />
                      )}
                    </div>
                    {conversation.subject && (
                      <p className="text-xs text-muted-foreground mb-1">
                        {conversation.subject}
                      </p>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {formatTimeAgo(conversation.updatedAt!.toString())}
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No conversations yet</p>
              <p className="text-sm">Start a new chat to begin learning!</p>
            </div>
          )}
        </div>
        
        {/* User Profile */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">
                {user ? getUserInitials(user) : 'U'}
              </span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">
                {user ? getUserName(user) : 'User'}
              </p>
              <div className="flex items-center text-xs text-muted-foreground">
                <Flame className="text-accent mr-1 w-3 h-3" />
                <span>{user?.studyStreak || 0} day streak</span>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setShowSettings(true)}
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-settings"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button 
                onClick={handleLogout}
                className="text-muted-foreground hover:text-destructive transition-colors"
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </>
  );
}
