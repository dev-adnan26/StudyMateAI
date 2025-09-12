# StudyMate: AI Learning Companion

## Overview

StudyMate is a full-stack web application that serves as an AI-powered learning companion designed to help students overcome procrastination, improve focus, and learn faster. The application combines personalized tutoring with productivity coaching through an intelligent chat interface.

Built as a modern web application with React frontend and Express backend, StudyMate provides users with personalized AI conversations, conversation history management, focus area tracking, and customizable learning preferences. The application features a sleek, dark-mode-first design with Apple-inspired minimal aesthetics and smooth animations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: Shadcn/ui component library built on Radix UI primitives for accessible, customizable components
- **Styling**: Tailwind CSS with custom CSS variables for theming, supporting dark/light modes
- **State Management**: TanStack Query for server state management with optimistic updates and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Theme System**: Custom theme provider supporting dark/light modes with CSS variables

### Backend Architecture
- **Framework**: Express.js with TypeScript for the REST API server
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: Replit Auth integration with session-based authentication using connect-pg-simple for session storage
- **API Structure**: RESTful endpoints for conversations, messages, user preferences, and focus areas
- **File Organization**: Modular structure with separate route handlers, storage layer, and database configuration

### Database Design
- **ORM**: Drizzle ORM with PostgreSQL dialect for type-safe database operations
- **Schema**: 
  - Users table with authentication data and user preferences (AI tone, study goals, streaks)
  - Conversations table for chat sessions with titles, subjects, and metadata
  - Messages table for individual chat messages with role-based content
  - Focus areas table for tracking user study subjects and goals
  - Sessions table for authentication session management
- **Relationships**: Proper foreign key relationships between users, conversations, and messages

### AI Integration
- **Provider**: OpenAI GPT-5 integration for AI chat responses
- **Features**: Configurable AI personality (friendly, professional, casual), conversation summarization, and message categorization
- **Error Handling**: Comprehensive error handling for API quota limits, authentication failures, and service unavailability

### Development Workflow
- **Build System**: Vite for fast development and optimized production builds
- **TypeScript**: Full TypeScript coverage across frontend, backend, and shared schemas
- **Code Organization**: Monorepo structure with shared types and schemas between client and server
- **Path Aliases**: Configured path aliases for clean imports (@/, @shared/, @assets/)

## External Dependencies

### Core Technologies
- **Database**: PostgreSQL via Neon serverless with connection pooling
- **AI Service**: OpenAI API for GPT-5 chat completions
- **Authentication**: Replit Auth system with OAuth support
- **Session Storage**: PostgreSQL-based session storage with connect-pg-simple

### UI Libraries
- **Component Library**: Radix UI primitives for accessible components
- **Icons**: Lucide React for consistent iconography
- **Styling**: Tailwind CSS with custom design tokens
- **Animations**: CSS-based animations with particle background effects

### Development Tools
- **Build Tool**: Vite with React plugin for fast development
- **ORM**: Drizzle Kit for database migrations and schema management
- **Validation**: Zod for runtime type validation
- **State Management**: TanStack Query for server state synchronization
- **Routing**: Wouter for lightweight client-side routing

### Hosting Platform
- **Platform**: Designed for Replit deployment with integrated authentication
- **Environment**: Configured for Replit's environment variables and development workflow
- **Asset Management**: Static asset serving through Vite's build process