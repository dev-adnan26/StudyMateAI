import {
  users,
  conversations,
  messages,
  focusAreas,
  type User,
  type UpsertUser,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type FocusArea,
  type InsertFocusArea,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, ilike, or } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Conversation operations
  getConversations(userId: string, search?: string, subject?: string): Promise<Conversation[]>;
  getConversation(id: string, userId: string): Promise<Conversation | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, userId: string, updates: Partial<Conversation>): Promise<Conversation | undefined>;
  deleteConversation(id: string, userId: string): Promise<void>;
  
  // Message operations
  getMessages(conversationId: string, userId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  // Focus area operations
  getFocusAreas(userId: string): Promise<FocusArea[]>;
  upsertFocusArea(focusArea: InsertFocusArea): Promise<FocusArea>;
  deleteFocusArea(id: string, userId: string): Promise<void>;
  
  // User preferences
  updateUserPreferences(userId: string, preferences: Partial<User>): Promise<User | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Conversation operations
  async getConversations(userId: string, search?: string, subject?: string): Promise<Conversation[]> {
    const conditions = [eq(conversations.userId, userId)];
    
    if (search) {
      const searchCondition = or(
        ilike(conversations.title, `%${search}%`),
        ilike(conversations.subject, `%${search}%`)
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }
    
    if (subject && subject !== "All") {
      conditions.push(eq(conversations.subject, subject));
    }
    
    return db
      .select()
      .from(conversations)
      .where(conditions.length > 1 ? and(...conditions) : conditions[0])
      .orderBy(desc(conversations.updatedAt));
  }

  async getConversation(id: string, userId: string): Promise<Conversation | undefined> {
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
    return conversation;
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConversation] = await db
      .insert(conversations)
      .values(conversation)
      .returning();
    return newConversation;
  }

  async updateConversation(id: string, userId: string, updates: Partial<Conversation>): Promise<Conversation | undefined> {
    const [updatedConversation] = await db
      .update(conversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .returning();
    return updatedConversation;
  }

  async deleteConversation(id: string, userId: string): Promise<void> {
    await db
      .delete(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  }

  // Message operations
  async getMessages(conversationId: string, userId: string): Promise<Message[]> {
    // Verify user owns the conversation first
    const conversation = await this.getConversation(conversationId, userId);
    if (!conversation) {
      throw new Error("Conversation not found or access denied");
    }

    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }

  // Focus area operations
  async getFocusAreas(userId: string): Promise<FocusArea[]> {
    return db
      .select()
      .from(focusAreas)
      .where(and(eq(focusAreas.userId, userId), eq(focusAreas.isActive, true)));
  }

  async upsertFocusArea(focusArea: InsertFocusArea): Promise<FocusArea> {
    const [existingArea] = await db
      .select()
      .from(focusAreas)
      .where(
        and(
          eq(focusAreas.userId, focusArea.userId),
          eq(focusAreas.subject, focusArea.subject)
        )
      );

    if (existingArea) {
      const [updatedArea] = await db
        .update(focusAreas)
        .set({ isActive: focusArea.isActive ?? true })
        .where(eq(focusAreas.id, existingArea.id))
        .returning();
      return updatedArea;
    } else {
      const [newArea] = await db
        .insert(focusAreas)
        .values(focusArea)
        .returning();
      return newArea;
    }
  }

  async deleteFocusArea(id: string, userId: string): Promise<void> {
    await db
      .delete(focusAreas)
      .where(and(eq(focusAreas.id, id), eq(focusAreas.userId, userId)));
  }

  // User preferences
  async updateUserPreferences(userId: string, preferences: Partial<User>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...preferences, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }
}

export const storage = new DatabaseStorage();
