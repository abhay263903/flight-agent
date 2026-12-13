import { groq } from "@ai-sdk/groq";
import { defineAgent } from "eve";

export default defineAgent({
  description:
    "Specialist auditor that checks contradicting cancellation reasons (e.g. weather vs operational), fact-checks viral compensation claims without guessing unverified DGCA numbers, and flags what the traveller could lose before acting.",
  model: groq("openai/gpt-oss-20b"),
  modelContextWindowTokens: 131_072,
});