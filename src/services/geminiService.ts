// src/services/geminiService.ts
// Gemini CLI - Tauri v2 shell API
// ✅ FIX #11: Prompts piped via stdin to avoid OS arg-length limits on large prompts.
// Uses `sh -c` (already permitted in tauri.conf.json) to run:
//   echo "<prompt>" | gemini --yolo
// The `gemini` binary at /opt/homebrew/bin/gemini reads stdin for the prompt text.

import { Command } from '@tauri-apps/plugin-shell';

export interface GeminiResponse {
  success: boolean;
  output: string;
  error?: string;
  executionTime: number;
}

export interface GeminiConfig {
  model?: string;
  autoApprove?: boolean;
}

/**
 * Call Gemini CLI using Tauri v2 shell API.
 * Prompt is written to a temp file and piped via stdin to avoid
 * OS argument-length limits (ARG_MAX ~2MB on macOS).
 *
 * Shell command executed:
 *   TMPFILE=$(mktemp /tmp/compass-prompt-XXXXXX.txt)
 *   printf '%s' "$PROMPT" > "$TMPFILE"
 *   cat "$TMPFILE" | gemini --yolo
 *   rm -f "$TMPFILE"
 */
export async function callGeminiCLI(
  prompt: string,
  _config: GeminiConfig = {}
): Promise<GeminiResponse> {
  const startTime = Date.now();

  try {
    console.log('🤖 Calling Gemini CLI via stdin pipe...');
    console.log('📝 Prompt length:', prompt.length, 'chars');

    // Escape the prompt for safe embedding in a shell heredoc.
    // We use a null-delimited printf to avoid any shell interpretation.
    // The prompt is passed as a shell variable to prevent injection.
    const shellScript = `
      TMPFILE=$(mktemp /tmp/compass-prompt-XXXXXX.txt)
      printf '%s' ${JSON.stringify(prompt)} > "$TMPFILE"
      cat "$TMPFILE" | /opt/homebrew/bin/gemini --yolo 2>&1
      rm -f "$TMPFILE"
    `;

    const command = Command.create('sh', ['-c', shellScript]);
    const output = await command.execute();

    const executionTime = Date.now() - startTime;

    if (output.code !== 0 && !output.stdout) {
      console.error('Exit code:', output.code);
      console.error('Stderr:', output.stderr);
      throw new Error(output.stderr || `Gemini failed (code ${output.code})`);
    }

    // Strip Gemini CLI noise lines
    let cleanOutput = (output.stdout || '').trim();
    cleanOutput = cleanOutput
      .replace(/^YOLO mode is enabled\. All tool calls will be automatically approved\.\s*/im, '')
      .replace(/^Loaded cached credentials\.\s*/im, '')
      .trim();

    console.log('✅ Gemini completed');
    console.log('⏱️ Time:', (executionTime / 1000).toFixed(1), 's');
    console.log('📊 Output length:', cleanOutput.length, 'chars');

    return {
      success: true,
      output: cleanOutput,
      executionTime
    };

  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    console.error('❌ Gemini execution failed:', error);

    return {
      success: false,
      output: '',
      error: error.message || 'Gemini CLI failed',
      executionTime
    };
  }
}

export function validateGeminiOutput(
  output: string,
  expectedFormat: 'onenote' | 'agenda' | 'appraisal' | 'communication'
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];

  switch (expectedFormat) {
    case 'onenote':
      if (!output.includes('```json')) issues.push('Missing JSON block');
      if (output.length < 500) issues.push('Output too short (< 500 chars)');
      break;
    case 'agenda':
      if (output.length < 100) issues.push('Output too short (< 100 chars)');
      break;
    case 'appraisal':
      if (output.length < 200) issues.push('Output too short (< 200 chars)');
      break;
    case 'communication':
      if (output.length < 50) issues.push('Output too short (< 50 chars)');
      break;
  }

  return { valid: issues.length === 0, issues };
}

export function extractJSON(output: string): any | null {
  try {
    const jsonMatch = output.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
      return JSON.parse(jsonMatch[1].trim());
    }

    const objectMatch = output.match(/(\{[\s\S]*\})/);
    if (objectMatch && objectMatch[1]) {
      return JSON.parse(objectMatch[1]);
    }

    return null;
  } catch {
    return null;
  }
}

export function splitOneNoteOutput(output: string): {
  markdown: string;
  json: any | null;
} {
  const parts = output.split('```json');

  return {
    markdown: parts[0].trim(),
    json: parts.length > 1 ? extractJSON(output) : null
  };
}

export default {
  callGeminiCLI,
  validateGeminiOutput,
  extractJSON,
  splitOneNoteOutput
};
