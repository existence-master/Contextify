import Conf from 'conf';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file if it exists
dotenv.config();

const config = new Conf({ projectName: 'contextify' });

export class ConfigManager {
  static getGeminiApiKey(): string | undefined {
    // 1. Check environment variable
    if (process.env.GEMINI_API_KEY) {
      return process.env.GEMINI_API_KEY;
    }

    // 2. Check global config
    const storedKey = config.get('GEMINI_API_KEY') as string | undefined;
    if (storedKey) {
      return storedKey;
    }

    return undefined;
  }

  static setGeminiApiKey(key: string): void {
    config.set('GEMINI_API_KEY', key);
  }

  static clearGeminiApiKey(): void {
    config.delete('GEMINI_API_KEY');
  }
}
