import type { ProductIdea } from './types';

type ProblemSignal = {
  text: string;
  subreddit: string;
  postId: string;
  postUrl: string;
  engagement: number;
};

type LLMProvider = 'openai' | 'groq' | 'huggingface' | 'gemini';

export class IdeaGenerator {
  private provider: LLMProvider;
  private apiKey: string;
  private model: string;

  constructor() {
    // Determine provider from env, default to groq (free tier)
    this.provider = (process.env.LLM_PROVIDER as LLMProvider) || 'groq';
    
    // Get API key based on provider
    if (this.provider === 'groq') {
      this.apiKey = process.env.GROQ_API_KEY || '';
      this.model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
    } else if (this.provider === 'huggingface') {
      this.apiKey = process.env.HUGGINGFACE_API_KEY || '';
      this.model = process.env.HUGGINGFACE_MODEL || 'mistralai/Mistral-7B-Instruct-v0.2';
    } else if (this.provider === 'gemini') {
      this.apiKey = process.env.GEMINI_API_KEY || '';
      this.model = process.env.GEMINI_MODEL || 'gemini-pro';
    } else {
      // OpenAI (default fallback)
      this.apiKey = process.env.OPENAI_API_KEY || '';
      this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    }

    if (!this.apiKey && this.provider !== 'huggingface') {
      console.warn(`${this.provider.toUpperCase()}_API_KEY not set. Idea generation will be mocked.`);
    }
  }

  async generateIdea(signal: ProblemSignal): Promise<ProductIdea> {
    // Hugging Face can work without API key, others need it
    if (!this.apiKey && this.provider !== 'huggingface') {
      console.warn(`No API key for ${this.provider}, using mock data`);
      return this.generateMockIdea(signal);
    }

    try {
      const prompt = this.buildPrompt(signal);
      let response: Response;
      let content: string;

      switch (this.provider) {
        case 'groq':
          content = await this.callGroq(prompt);
          break;
        case 'huggingface':
          content = await this.callHuggingFace(prompt);
          break;
        case 'gemini':
          content = await this.callGemini(prompt);
          break;
        default:
          content = await this.callOpenAI(prompt);
      }

      return this.parseIdeaResponse(content, signal);
    } catch (error) {
      console.error(`Error generating idea with ${this.provider}:`, error);
      // Fall back to mock data on any error
      return this.generateMockIdea(signal);
    }
  }

  private async callOpenAI(prompt: string): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a product strategist who generates startup ideas based on real problems. Generate concise, actionable product ideas.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      if (response.status === 429) {
        console.warn('OpenAI quota exceeded. Falling back to mock data.');
      }
      throw new Error(`OpenAI API error (${response.status}): ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('No content in OpenAI response');
    return content;
  }

  private async callGroq(prompt: string): Promise<string> {
    // Groq has a generous free tier - https://console.groq.com
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a product strategist who generates startup ideas based on real problems. Generate concise, actionable product ideas.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      throw new Error(`Groq API error (${response.status}): ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('No content in Groq response');
    return content;
  }

  private async callHuggingFace(prompt: string): Promise<string> {
    // Hugging Face Inference API - free tier available
    const apiUrl = `https://api-inference.huggingface.co/models/${this.model}`;
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey && { Authorization: `Bearer ${this.apiKey}` }),
      },
      body: JSON.stringify({
        inputs: `You are a product strategist. Generate a product idea based on this problem:\n\n${prompt}\n\nReturn ONLY valid JSON in this format: {"title": "...", "elevatorPitch": "...", "targetAudience": "...", "painPoint": "...", "scores": {"pain": 1-10, "willingnessToPay": 1-10, "competition": 1-10, "tam": 1-10}}`,
        parameters: {
          max_new_tokens: 500,
          temperature: 0.7,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(`Hugging Face API error (${response.status}): ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    // Hugging Face returns different formats, try to extract text
    const content = Array.isArray(data) ? data[0]?.generated_text : data.generated_text || data[0]?.generated_text;
    if (!content) throw new Error('No content in Hugging Face response');
    return content;
  }

  private async callGemini(prompt: string): Promise<string> {
    // Google Gemini API - free tier available
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are a product strategist who generates startup ideas based on real problems. Generate concise, actionable product ideas.\n\n${prompt}`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      throw new Error(`Gemini API error (${response.status}): ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) throw new Error('No content in Gemini response');
    return content;
  }

  private buildPrompt(signal: ProblemSignal): string {
    return `Based on this problem discussion from Reddit, generate a product idea:

Problem Context:
${signal.text}

Subreddit: r/${signal.subreddit}
Engagement: ${signal.engagement} upvotes/comments

Generate a product idea in the following JSON format:
{
  "title": "Short product name",
  "elevatorPitch": "One sentence description",
  "targetAudience": "Who would use this",
  "painPoint": "The specific problem being solved",
  "scores": {
    "pain": 1-10,
    "willingnessToPay": 1-10,
    "competition": 1-10,
    "tam": 1-10
  }
}

Return ONLY valid JSON, no markdown formatting.`;
  }

  private parseIdeaResponse(content: string, signal: ProblemSignal): ProductIdea {
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : content;
      const parsed = JSON.parse(jsonStr);

      const overallScore =
        (parsed.scores.pain +
          parsed.scores.willingnessToPay +
          parsed.scores.tam -
          parsed.scores.competition) /
        4;

      return {
        id: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
        title: parsed.title || 'Untitled Product',
        elevatorPitch: parsed.elevatorPitch || '',
        targetAudience: parsed.targetAudience || '',
        painPoint: parsed.painPoint || '',
        overallScore: Math.round(overallScore * 10) / 10,
        scores: {
          pain: parsed.scores?.pain || 5,
          willingnessToPay: parsed.scores?.willingnessToPay || 5,
          competition: parsed.scores?.competition || 5,
          tam: parsed.scores?.tam || 5,
        },
        sourceSubreddit: signal.subreddit,
        sourcePostUrl: `https://reddit.com${signal.postUrl}`,
        sourcePostId: signal.postId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error parsing LLM response:', error);
      return this.generateMockIdea(signal);
    }
  }

  private generateMockIdea(signal: ProblemSignal): ProductIdea {
    const mockScores = {
      pain: Math.floor(Math.random() * 5) + 5,
      willingnessToPay: Math.floor(Math.random() * 5) + 5,
      competition: Math.floor(Math.random() * 5) + 3,
      tam: Math.floor(Math.random() * 5) + 5,
    };

    const overallScore =
      (mockScores.pain + mockScores.willingnessToPay + mockScores.tam - mockScores.competition) /
      4;

    return {
      id: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      title: `Solution for ${signal.subreddit} Problem`,
      elevatorPitch: `A product that addresses the problem discussed in r/${signal.subreddit}`,
      targetAudience: 'Users experiencing this problem',
      painPoint: signal.text.substring(0, 200) + '...',
      overallScore: Math.round(overallScore * 10) / 10,
      scores: mockScores,
      sourceSubreddit: signal.subreddit,
      sourcePostUrl: `https://reddit.com${signal.postUrl}`,
      sourcePostId: signal.postId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

