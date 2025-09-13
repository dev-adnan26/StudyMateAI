import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Paperclip, Download, Share, Star } from 'lucide-react';
import { Brain } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';
import DOMPurify from 'dompurify';
import type { Message, Conversation } from '@shared/schema';

interface ChatInterfaceProps {
  conversationId?: string;
}

export default function ChatInterface({ conversationId }: ChatInterfaceProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch conversation details
  const { data: conversation } = useQuery<Conversation>({
    queryKey: ['/api/conversations', conversationId],
    enabled: !!conversationId && !!user,
    refetchInterval: false,
  });

  // Fetch messages for the conversation
  const { data: messages, isLoading: messagesLoading, error } = useQuery<Message[]>({
    queryKey: ['/api/conversations', conversationId, 'messages'],
    enabled: !!conversationId && !!user,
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

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!conversationId) {
        throw new Error('No conversation selected');
      }
      
      return apiRequest('POST', `/api/conversations/${conversationId}/messages`, {
        content,
        role: 'user',
      });
    },
    onMutate: () => {
      setIsTyping(true);
    },
    onSuccess: () => {
      // Invalidate and refetch messages
      queryClient.invalidateQueries({ queryKey: ['/api/conversations', conversationId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
      setMessageInput('');
      setIsTyping(false);
    },
    onError: (error) => {
      setIsTyping(false);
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
      // Show the specific error message from the backend
      const errorMessage = (error as Error).message || "Failed to send message. Please try again.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Toggle star mutation
  const toggleStarMutation = useMutation({
    mutationFn: async () => {
      if (!conversationId || !conversation) return;
      
      return apiRequest('PATCH', `/api/conversations/${conversationId}`, {
        isStarred: !conversation.isStarred,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/conversations', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [messageInput]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !conversationId) return;
    
    const content = messageInput.trim();
    sendMessageMutation.mutate(content);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessage = (content: string) => {
    // Enhanced formatting for proper text display
    let formatted = content
      // First handle code blocks
      .replace(/```([\s\S]*?)```/g, '<pre class="bg-muted p-3 rounded-lg overflow-x-auto text-sm my-4"><code>$1</code></pre>')
      .replace(/`([^`]+)`/g, '<code class="bg-muted px-1 py-0.5 rounded text-sm">$1</code>')
      
      // Handle headings with proper spacing
      .replace(/### (.*?)(\n|$)/g, '<h3 class="text-lg font-semibold mt-6 mb-3">$1</h3>')
      .replace(/## (.*?)(\n|$)/g, '<h2 class="text-xl font-semibold mt-6 mb-4">$1</h2>')
      .replace(/# (.*?)(\n|$)/g, '<h1 class="text-2xl font-bold mt-6 mb-4">$1</h1>')
      
      // Handle emphasis
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      
      // Handle lists
      .replace(/^- (.*?)$/gm, '<li class="ml-4">• $1</li>')
      .replace(/^(\d+)\. (.*?)$/gm, '<li class="ml-4">$1. $2</li>')
      
      // Handle paragraph breaks - double newlines become paragraphs
      .replace(/\n\n+/g, '</p><p class="mb-4">')
      .replace(/\n/g, '<br>');
    
    // Wrap in paragraph tags if not already wrapped
    if (!formatted.startsWith('<')) {
      formatted = '<p class="mb-4">' + formatted;
    }
    if (!formatted.endsWith('>')) {
      formatted = formatted + '</p>';
    }
    
    // Clean up any empty paragraphs
    formatted = formatted.replace(/<p class="mb-4"><\/p>/g, '');
    
    // Sanitize the HTML to prevent XSS attacks
    return DOMPurify.sanitize(formatted);
  };

  if (!conversationId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background">
        <Brain className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Welcome to StudyMate</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Select a conversation from the sidebar or create a new chat to start learning with your AI tutor.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="bg-card border-b border-border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">
              {conversation?.title || 'Loading...'}
            </h1>
            <p className="text-sm text-muted-foreground">
              AI Tutor • {user?.aiTone || 'Friendly'} Mode • Ready to help
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-export"
            >
              <Download className="w-5 h-5" />
            </button>
            <button 
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-share"
            >
              <Share className="w-5 h-5" />
            </button>
            <button 
              onClick={() => toggleStarMutation.mutate()}
              className={`transition-colors ${
                conversation?.isStarred 
                  ? 'text-accent' 
                  : 'text-muted-foreground hover:text-accent'
              }`}
              data-testid="button-star"
            >
              <Star className={`w-5 h-5 ${conversation?.isStarred ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>
      
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {messagesLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-start space-x-3 animate-pulse">
                <div className="w-8 h-8 bg-muted rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : messages && messages.length > 0 ? (
          messages.map((message: Message) => (
            <div 
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'items-start space-x-3'
              }`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center flex-shrink-0">
                  <Brain className="text-white w-4 h-4" />
                </div>
              )}
              
              <div 
                className={`message-bubble ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-6 py-4'
                    : 'bg-card border border-border rounded-2xl rounded-tl-sm px-6 py-4 max-w-4xl'
                }`}
              >
                <div 
                  dangerouslySetInnerHTML={{ 
                    __html: formatMessage(message.content) 
                  }}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Start the conversation!</p>
            <p className="text-sm">Ask me anything about your studies.</p>
          </div>
        )}
        
        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center flex-shrink-0">
              <Brain className="text-white w-4 h-4" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-6 py-4">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Chat Input */}
      <div className="bg-card border-t border-border p-6">
        <div className="flex items-end space-x-4">
          <div className="flex-1 relative">
            <textarea 
              ref={textareaRef}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything about your studies..." 
              className="w-full px-4 py-3 pr-12 bg-input border border-border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-ring max-h-32 min-h-[48px]"
              rows={1}
              disabled={sendMessageMutation.isPending}
              data-testid="textarea-message"
            />
            <button 
              className="absolute right-3 bottom-3 text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-attach"
            >
              <Paperclip className="w-4 h-4" />
            </button>
          </div>
          
          <button 
            onClick={handleSendMessage}
            disabled={!messageInput.trim() || sendMessageMutation.isPending}
            className="px-6 py-3 bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground rounded-xl font-medium transition-colors flex items-center"
            data-testid="button-send"
          >
            <Send className="mr-2 w-4 h-4" />
            Send
          </button>
        </div>
        
        <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
          <div className="flex items-center space-x-4">
            <span>AI Tone: <strong className="text-primary">{user?.aiTone || 'Friendly'}</strong></span>
            <span>•</span>
            <span>Press Enter to send</span>
          </div>
          <span>StudyMate AI can make mistakes. Verify important information.</span>
        </div>
      </div>
    </div>
  );
}
