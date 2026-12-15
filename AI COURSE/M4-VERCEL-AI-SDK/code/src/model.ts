import dotenv from 'dotenv';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';
import {customProvider} from 'ai'

dotenv.config()

export const ai = customProvider({
    languageModels: {
        smart: google('gemini-3.8-flash1'),
        cheap: google('gemini-3.5-flash-lite'),
        fast: groq('openai/gpt-oss-20b'),
    }
}); 