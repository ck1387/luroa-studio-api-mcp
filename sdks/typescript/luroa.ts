/**
 * Zero-dependency TypeScript / Node.js 18+ SDK for Luroa AI Studio REST API & Remote MCP.
 * Specification: https://luroa.ai/openapi.json
 */
export interface GenerateImageParams {
  prompt: string;
  model?: 'gpt-image-2-6' | 'gpt-image-2-5';
  resolution?: '1K' | '2K' | '4K';
  aspect_ratio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | 'auto';
  count?: 1 | 2 | 3 | 4;
  image_urls?: string[];
}

export interface GenerateVideoParams {
  prompt: string;
  model?: 'minimax-h3';
  resolution?: '480p' | '768p';
  aspect_ratio?: '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9';
  duration?: 4 | 5 | 6 | 8 | 10 | 15;
  sound?: boolean;
  image_url?: string;
  end_image_url?: string;
  reference_image_urls?: string[];
  batch?: boolean;
}

export class LuroaClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(apiKey: string, baseUrl = 'https://luroa.ai') {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private async post<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
    return data as T;
  }

  async listMcpTools(): Promise<unknown> {
    const res = await fetch(`${this.baseUrl}/api/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    return res.json();
  }

  async generateImage(params: GenerateImageParams) {
    const isEdit = Boolean(params.image_urls?.length);
    return this.post('/api/ai/generate', {
      provider: 'auto',
      mediaType: 'image',
      model: params.model || (isEdit ? 'gpt-image-2-5' : 'gpt-image-2-6'),
      scene: isEdit ? 'image-to-image' : 'text-to-image',
      prompt: params.prompt,
      options: {
        resolution: params.resolution || '2K',
        aspect_ratio: params.aspect_ratio || '1:1',
        n: params.count || 1,
        ...(isEdit ? { image_input: params.image_urls } : {}),
      },
    });
  }

  async generateVideo(params: GenerateVideoParams) {
    const imageInput = params.image_url
      ? params.end_image_url
        ? [params.image_url, params.end_image_url]
        : [params.image_url]
      : params.reference_image_urls;
    return this.post('/api/ai/generate', {
      provider: 'auto',
      mediaType: 'video',
      model: params.model || 'minimax-h3',
      scene: imageInput?.length ? 'image-to-video' : 'text-to-video',
      prompt: params.prompt,
      batch: Boolean(params.batch),
      options: {
        resolution: params.resolution || '768p',
        aspect_ratio: params.aspect_ratio || '16:9',
        duration: params.duration || 5,
        sound: params.sound ?? true,
        ...(imageInput?.length ? { image_input: imageInput } : {}),
        ...(params.end_image_url ? { end_frame: true } : {}),
      },
    });
  }

  async queryRun(taskId: string) {
    return this.post('/api/ai/query', { taskId });
  }

  async presignImageUpload(contentType: 'image/jpeg' | 'image/png' | 'image/webp', size: number) {
    return this.post('/api/storage/presign-image', { contentType, size });
  }

  async accountStatus() {
    return this.post('/api/user/get-user-credits', {});
  }
}
