import { GoogleGenerativeAI } from '@google/generative-ai';
import { ConfigManager } from './config.js';

export class LLMService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    const apiKey = ConfigManager.getGeminiApiKey();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set. Please run "contextify init" first.');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    // User requested gemini-2.5-flash explicitly.
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  }

  async generateContext(
    folderPath: string,
    fileContents: string,
    subfolderContexts: string
  ): Promise<string> {
    const prompt = `
You are an expert software engineer and technical writer.
Your task is to write a "CONTEXT.md" file for the directory: "${folderPath}".

This file helps coding agents and developers understand the purpose and contents of this directory.

Input Data:
1. **File Contents** (Files in this directory):
${fileContents || '(No relevant text files in this directory)'}

2. **Subfolder Contexts** (Summaries of immediate subdirectories):
${subfolderContexts || '(No subdirectories with context)'}

Instructions:
- Write a clear, concise summary of what this directory does.
- Describe the key files and their responsibilities.
- Synthesize the information from the subfolders to give a high-level overview of the architecture below this point.
- Format the output in clean Markdown.
- Do NOT include the full content of the files, just the analysis.
- Structure it with sections like: "# Context: [Directory Name]", "## Purpose", "## Key Files", "## Sub-modules".
`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Error generating context with Gemini:', error);
      throw error;
    }
  }

  async updateContext(
    folderPath: string,
    oldContext: string,
    fileContents: string,
    subfolderContexts: string
  ): Promise<string> {
    const prompt = `
You are an expert software engineer.
You are updating an existing "CONTEXT.md" file for the directory: "${folderPath}".

Input Data:
1. **Existing CONTEXT.md**:
${oldContext}

2. **Current File Contents**:
${fileContents || '(No relevant text files)'}

3. **Current Subfolder Contexts**:
${subfolderContexts || '(No subdirectories)'}

Instructions:
- Update the "CONTEXT.md" to reflect the current state of the code and submodules.
- **CRITICAL**: Preserve any manual notes, architectural decisions, or "gotchas" that the user might have added to the old file.
- If the code contradicts the old context, update the facts but try to keep the "spirit" of the manual documentation.
- Synthesize the new subfolder contexts into the summary.
- Return the fully updated Markdown content.
`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Error updating context with Gemini:', error);
      throw error;
    }
  }
}
