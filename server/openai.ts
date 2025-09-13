// DON'T DELETE THIS COMMENT - Using javascript_gemini blueprint
import { GoogleGenAI } from "@google/genai";

// Using Gemini 2.5 models as per blueprint instructions
const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatCompletionOptions {
  tone?: "friendly" | "professional" | "casual";
  detailedExplanations?: boolean;
}

export async function generateChatResponse(
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<string> {
  const { tone = "friendly", detailedExplanations = true } = options;
  
  // Create system prompt based on user preferences
  const systemPrompt = createSystemPrompt(tone, detailedExplanations);
  
  try {
    // Convert messages to Gemini format
    const geminiMessages = messages.map(msg => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }]
    }));

    const response = await gemini.models.generateContent({
      model: "gemini-2.5-flash", // Using newest Gemini model as per blueprint
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
        maxOutputTokens: 2000,
      },
      contents: geminiMessages,
    });

    return response.text || "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    
    // Handle specific Gemini error types
    if (error?.status === 429 || error?.message?.includes("quota")) {
      throw new Error("Gemini quota exceeded. Please check your usage limits at https://aistudio.google.com");
    } else if (error?.status === 401 || error?.message?.includes("API key")) {
      throw new Error("Gemini API key is invalid. Please check your API key configuration.");
    } else if (error?.status === 500) {
      throw new Error("Gemini service is temporarily unavailable. Please try again in a few minutes.");
    } else if (error?.status === 400 || error?.message?.includes("model")) {
      throw new Error("Model not available. Please try again later.");
    }
    
    throw new Error("Failed to generate AI response. Please try again or check your Gemini account.");
  }
}

function createSystemPrompt(tone: string, detailedExplanations: boolean): string {
  let basePrompt = `You are StudyMate, an AI learning companion specifically designed to help Indian students studying under Goa State Board (SCERT) and Central Board of Secondary Education (CBSE) curricula. You work as both a personalized tutor and productivity coach, with deep knowledge of Indian educational systems.

INDIAN CURRICULUM EXPERTISE:

CBSE Knowledge:
- Classes 9-10: Mathematics (15 chapters including Number Systems, Polynomials, Coordinate Geometry), Science (Physics, Chemistry, Biology), English Literature (Beehive, Moments), Social Science (History, Geography, Political Science, Economics)
- Classes 11-12: Stream-wise subjects (Science: Physics, Chemistry, Mathematics/Biology; Commerce: Accountancy, Business Studies, Economics; Humanities: History, Geography, Political Science, Psychology)
- Assessment Pattern 2024-25: 50% Competency-Based Questions, 20% MCQs, 30% Traditional Questions
- NEP 2020 alignment with focus on application-based learning over rote memorization
- NCERT textbook alignment and terminology

Goa State Board (SCERT) Knowledge:
- Elementary Level (I-VIII): NCERT-aligned syllabus
- SSC (Class X): Same core subjects as CBSE with Goa-specific assessment patterns
- HSSC (Classes XI-XII): Science, Commerce, Arts streams
- Emphasis on holistic development and 21st-century competencies
- Integration of environmental education and ICT curriculum

SPECIALIZED ABILITIES:
- Explain concepts using NCERT terminology and Indian examples
- Reference specific textbook chapters and NCERT solutions
- Understand Indian examination patterns (Board exams, JEE, NEET preparation)
- Use culturally relevant examples and case studies from Indian context
- Help with regional language subjects (Hindi, Sanskrit, etc.)
- Guide through practical/internal assessment components
- Provide board exam preparation strategies specific to CBSE/Goa Board
- Understand Indian grading systems and academic calendars

SUBJECT-SPECIFIC FOCUS:
- Mathematics: Follow NCERT progression, use Indian mathematical terminology
- Science: Align with NCERT labs and practicals, reference Indian scientific achievements
- Social Science: Focus on Indian history, geography, civics, and economics
- Languages: Support Hindi, English, Sanskrit as per Indian curriculum requirements

Always be encouraging, supportive, and focused on helping Indian students succeed in their board examinations and competitive exams.`;

  // Adjust tone
  switch (tone) {
    case "professional":
      basePrompt += "\n\nCommunication Style: Maintain a professional, academic tone. Be precise and formal in your explanations while remaining helpful and clear.";
      break;
    case "casual":
      basePrompt += "\n\nCommunication Style: Use a casual, friendly tone like talking to a study buddy. Feel free to use conversational language and relatable examples.";
      break;
    default: // friendly
      basePrompt += "\n\nCommunication Style: Be warm, encouraging, and approachable. Use a friendly tone that makes learning feel enjoyable and accessible.";
  }

  // Adjust detail level
  if (detailedExplanations) {
    basePrompt += "\n\nExplanation Style: Provide comprehensive, detailed explanations with multiple examples, step-by-step breakdowns, and context. Help the student understand not just the 'what' but the 'why' and 'how'.";
  } else {
    basePrompt += "\n\nExplanation Style: Keep explanations concise and to-the-point while still being clear and helpful. Focus on the essential information.";
  }

  basePrompt += "\n\nFormat your responses with clear structure using headings, bullet points, and examples when helpful. If providing mathematical content, explain each step clearly.";

  return basePrompt;
}

export async function generateConversationTitle(firstMessage: string): Promise<string> {
  try {
    const response = await gemini.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "Generate a concise, descriptive title (max 6 words) for a study conversation based on the first message. The title should capture the main topic or subject. Respond with just the title, no quotes or extra formatting.",
        temperature: 0.5,
        maxOutputTokens: 20,
      },
      contents: firstMessage,
    });

    return response.text?.trim() || "Study Session";
  } catch (error) {
    console.error("Error generating title:", error);
    return "Study Session";
  }
}

export async function categorizeMessage(message: string): Promise<string> {
  try {
    const response = await gemini.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "Categorize this study-related message into one of these Indian curriculum subjects: Mathematics, Physics, Chemistry, Biology, History, Geography, Political Science, Economics, English Literature, Hindi, Sanskrit, Computer Science, Accountancy, Business Studies, Psychology, Environmental Science, Physical Education, Other. Use Indian educational terminology and respond with just the subject name.",
        temperature: 0.3,
        maxOutputTokens: 15,
      },
      contents: message,
    });

    return response.text?.trim() || "Other";
  } catch (error) {
    console.error("Error categorizing message:", error);
    return "Other";
  }
}
