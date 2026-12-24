/** To add a provider: write one file in this folder and list it here. Nothing else changes. */
import { anthropic } from './anthropic.provider';
import { gemini } from './gemini.provider';
import { openai, openaiCompatible } from './openai.provider';
import { Provider } from './provider.types';

export const providers: Record<string, Provider> = { openai, anthropic, gemini, openai_compatible: openaiCompatible };
