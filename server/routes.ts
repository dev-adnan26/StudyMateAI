import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { generateChatResponse, generateConversationTitle, categorizeMessage } from "./openai";
import { insertConversationSchema, insertMessageSchema, insertFocusAreaSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Conversation routes
  app.get('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { search, subject } = req.query;
      
      const conversations = await storage.getConversations(
        userId, 
        search as string, 
        subject as string
      );
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/conversations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const conversation = await storage.getConversation(conversationId, userId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      res.json(conversation);
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.post('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationData = insertConversationSchema.parse({
        ...req.body,
        userId,
      });
      
      const conversation = await storage.createConversation(conversationData);
      res.status(201).json(conversation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid conversation data", errors: error.errors });
      }
      console.error("Error creating conversation:", error);
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  app.patch('/api/conversations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      const updates = req.body;
      
      const conversation = await storage.updateConversation(conversationId, userId, updates);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      res.json(conversation);
    } catch (error) {
      console.error("Error updating conversation:", error);
      res.status(500).json({ message: "Failed to update conversation" });
    }
  });

  app.delete('/api/conversations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      await storage.deleteConversation(conversationId, userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ message: "Failed to delete conversation" });
    }
  });

  // Message routes
  app.get('/api/conversations/:id/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const messages = await storage.getMessages(conversationId, userId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/conversations/:id/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      // Verify conversation exists and user owns it
      const conversation = await storage.getConversation(conversationId, userId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      const messageData = insertMessageSchema.parse({
        ...req.body,
        conversationId,
      });

      // Save user message
      const userMessage = await storage.createMessage(messageData);

      // Get user preferences for AI response
      const user = await storage.getUser(userId);
      const aiTone = user?.aiTone || "friendly";
      const detailedExplanations = user?.detailedExplanations ?? true;

      // Get conversation history for context
      const messages = await storage.getMessages(conversationId, userId);
      const chatHistory = messages.map(msg => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      }));

      // Generate AI response
      const aiResponse = await generateChatResponse(chatHistory, {
        tone: aiTone,
        detailedExplanations,
      });

      // Save AI response
      const assistantMessage = await storage.createMessage({
        conversationId,
        content: aiResponse,
        role: "assistant",
      });

      // Update conversation timestamp
      await storage.updateConversation(conversationId, userId, {
        updatedAt: new Date(),
      });

      // If this is the first message, generate a title and categorize
      if (messages.length <= 1) {
        const title = await generateConversationTitle(messageData.content);
        const subject = await categorizeMessage(messageData.content);
        
        await storage.updateConversation(conversationId, userId, {
          title,
          subject,
        });
      }

      res.status(201).json({
        userMessage,
        assistantMessage,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // Focus areas routes
  app.get('/api/focus-areas', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const focusAreas = await storage.getFocusAreas(userId);
      res.json(focusAreas);
    } catch (error) {
      console.error("Error fetching focus areas:", error);
      res.status(500).json({ message: "Failed to fetch focus areas" });
    }
  });

  app.post('/api/focus-areas', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const focusAreaData = insertFocusAreaSchema.parse({
        ...req.body,
        userId,
      });
      
      const focusArea = await storage.upsertFocusArea(focusAreaData);
      res.status(201).json(focusArea);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid focus area data", errors: error.errors });
      }
      console.error("Error creating focus area:", error);
      res.status(500).json({ message: "Failed to create focus area" });
    }
  });

  app.delete('/api/focus-areas/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const focusAreaId = req.params.id;
      
      await storage.deleteFocusArea(focusAreaId, userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting focus area:", error);
      res.status(500).json({ message: "Failed to delete focus area" });
    }
  });

  // User preferences routes
  app.patch('/api/user/preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const preferences = req.body;
      
      const updatedUser = await storage.updateUserPreferences(userId, preferences);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user preferences:", error);
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
