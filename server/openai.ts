import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_KEY || process.env.API_KEY 
});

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
    const response = await openai.chat.completions.create({
      model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    return response.choices[0].message.content || "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error: any) {
    console.error("OpenAI API Error:", error);
    
    // Handle specific OpenAI error types
    if (error?.status === 429) {
      throw new Error("OpenAI quota exceeded. Please check your billing and add credits to your OpenAI account at https://platform.openai.com/account/billing");
    } else if (error?.status === 401) {
      throw new Error("OpenAI API key is invalid. Please check your API key configuration.");
    } else if (error?.status === 500) {
      throw new Error("OpenAI service is temporarily unavailable. Please try again in a few minutes.");
    }
    
    throw new Error("Failed to generate AI response. Please try again or check your OpenAI account.");
  }
}

function createSystemPrompt(tone: string, detailedExplanations: boolean): string {
  let basePrompt = `You are StudyMate, an AI learning companion designed to help students overcome procrastination, improve focus, and learn faster. You work as both a personalized tutor and productivity coach.

Your core abilities:
- Explain concepts in multiple ways with clear examples
- Generate practice exercises and quizzes
- Help break down assignments into manageable steps
- Offer productivity techniques (Pomodoro, time management, motivational strategies)
- Provide study strategies and learning techniques
- Answer questions across various subjects (Math, Science, History, Language Arts, etc.)
- Help with homework and test preparation

Always be encouraging, supportive, and focused on helping the student succeed.`;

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
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "Generate a concise, descriptive title (max 6 words) for a study conversation based on the first message. The title should capture the main topic or subject. Respond with just the title, no quotes or extra formatting."
        },
        {
          role: "user",
          content: firstMessage
        }
      ],
      temperature: 0.5,
      max_tokens: 20,
    });

    return response.choices[0].message.content?.trim() || "Study Session";
  } catch (error) {
    console.error("Error generating title:", error);
    return "Study Session";
  }
}

export async function categorizeMessage(message: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Categorize this study-related message into one of these subjects: Mathematics, Physics, Chemistry, Biology, History, English, Computer Science, Psychology, Economics, Other. Respond with just the subject name.`
        },
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0.3,
      max_tokens: 10,
    });

    return response.choices[0].message.content?.trim() || "Other";
  } catch (error) {
    console.error("Error categorizing message:", error);
    return "Other";
  }
}
