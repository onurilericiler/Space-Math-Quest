/**
 * Application Configuration
 * Enter your OpenAI compatible API key, this one is free from Groq for trial
 * Set the EXPO_PUBLIC_GROQ_API_KEY environment variable with your API key
 */
export const config = {
  apiKey: "",
  aiBaseUrl: "https://api.groq.com/openai/v1",
  aiModel: "groq/compound-mini",
  logServerPort: 3000,
  logServerIp: "192.168.0.13"
};