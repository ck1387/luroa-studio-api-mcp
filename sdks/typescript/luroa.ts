/**
 * Zero-dependency TypeScript / Node.js 18+ SDK for Luroa AI Studio REST API v1 & Remote MCP.
 * Interactive API Reference: https://luroa.ai/api-reference
 * OpenAPI 3.1 Specification: https://luroa.ai/api/v1/openapi.json
 */

export interface ModelCatalogItem {
  id: string;
  label: string;
  media_type: 'image' | 'video';
  scenes: string[];
  resolutions: string[];
  aspect_ratios: string[];
  durations: number[] | null;
  max_count: number | null;
  max_reference_images: number;
  supports_end_frame: boolean;
  supports_native_audio: boolean;
  included_in_unlimited_plans: boolean;
}

export interface ModelsResponse {
  models: ModelCatalogItem[];
  notes: {
    billing: string;
    access: string;
    batch_queue: string;
  };
}

export interface FullSpeedMeter {
  percent: number;
  refilling_in_minutes: number;
  speed_pack_clips: number;
}

export interface AccountResponse {
  active_subscription: boolean;
  plan: string | null;
  interval: string | null;
  period_end: string | null;
  renewal_off: boolean;
  max_concurrent: number;
  batch_queue_cap: number;
  full_speed_meter: FullSpeedMeter | null;
}

export interface CreateImageParams {
  prompt: string;
  model?: 'gpt-image-2-6' | 'gpt-image-2-5';
  image_urls?: string[];
  resolution?: '1K' | '2K' | '4K';
  aspect_ratio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9' | '9:21' | 'auto';
  count?: 1 | 2 | 3 | 4;
  output_format?: 'png' | 'jpeg' | 'webp';
}

export interface CreateVideoParams {
  prompt: string;
  model?: 'minimax-h3';
  duration?: number;
  resolution?: '480p' | '768p';
  aspect_ratio?: '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '3:2' | '2:3' | '21:9';
  audio_mode?: 'sound' | 'ambient' | 'silent';
  sound?: boolean;
  image_url?: string;
  end_image_url?: string;
  reference_image_urls?: string[];
  first_frame_lock?: boolean;
  prompt_optimization?: 'enhance' | 'raw';
  negative_prompt?: string;
  queue_if_busy?: boolean;
  /** @deprecated Use queue_if_busy instead. */
  batch?: boolean;
}

/** Backward-compatible parameter type aliases. */
export type GenerateImageParams = CreateImageParams;
export type GenerateVideoParams = CreateVideoParams;

export interface CreateRunResponse {
  id: string;
  status: string;
  media_type: 'image' | 'video';
  model: string;
  queued: boolean;
  batched: boolean;
  queue_eta_seconds: number | null;
  batch?: { queued: number; cap: number; slots: number } | null;
}

export interface RunStatusResponse {
  id: string;
  status: string;
  media_type: string | null;
  prompt: string | null;
  images: string[];
  videos: string[];
  result_url: string | null;
  queued: boolean;
  batched: boolean;
  queue_eta_seconds: number | null;
  error_message: string | null;
}

export interface ListRunsParams {
  media_type?: 'image' | 'video';
  status?: 'pending' | 'processing' | 'queued' | 'success' | 'failed' | 'canceled';
  limit?: number;
  page?: number;
}

export interface RunListItem {
  id: string;
  media_type: string | null;
  status: string;
  model: string | null;
  prompt: string | null;
  result_url: string | null;
  expired: boolean;
  created_at: string | null;
}

export interface ListRunsResponse {
  items: RunListItem[];
  limit: number;
  page: number;
}

export interface BatchRunItem {
  id: string;
  status: string;
  model: string | null;
  media_type: string | null;
  prompt: string;
  result_url: string | null;
  start_at: string | null;
  ready_at: string | null;
  created_at: string | null;
  error_message: string | null;
}

export interface BatchQueueResponse {
  batch_id: string | null;
  slots: number;
  cap: number;
  queued: number;
  running: number;
  can_add: number;
  runs: BatchRunItem[];
}

export interface PresignUploadResponse {
  upload_url: string;
  url: string;
  method: 'PUT';
  content_type: string;
}

export interface InlineUploadResponse {
  url: string;
  mime_type: string;
  deduped: boolean;
}

export class LuroaClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(apiKey = '', baseUrl = 'https://luroa.ai') {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    body?: Record<string, unknown>,
    auth = true,
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'luroa-ts-sdk/1.2',
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let data: unknown = text;
    try {
      data = JSON.parse(text);
    } catch {
      // Keep raw text for error reporting
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
    return data as T;
  }

  /** Public catalog of dual-engine image & video models (no auth required). */
  async listModels(): Promise<ModelsResponse> {
    return this.request<ModelsResponse>('GET', '/api/v1/models', undefined, false);
  }

  /** Public Streamable HTTP MCP discovery (no auth required). */
  async listMcpTools(): Promise<unknown> {
    return this.request('POST', '/api/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, false);
  }

  /** Get active subscription plan, parallel slots, batch cap, and full-speed meter. */
  async getAccount(): Promise<AccountResponse> {
    return this.request<AccountResponse>('GET', '/api/v1/account');
  }

  /** Backward-compatible alias for getAccount(). */
  async accountStatus(): Promise<AccountResponse> {
    return this.getAccount();
  }

  /** Generate 1K/2K/4K stills (GPT Image 2.6) or edit 1-4 photos (GPT Image 2.5). */
  async generateImage(params: CreateImageParams): Promise<CreateRunResponse> {
    const body: Record<string, unknown> = {
      prompt: params.prompt,
      resolution: params.resolution ?? '2K',
      count: params.count ?? 1,
    };
    if (params.model !== undefined) body.model = params.model;
    if (params.image_urls?.length) body.image_urls = params.image_urls;
    if (params.aspect_ratio !== undefined) body.aspect_ratio = params.aspect_ratio;
    if (params.output_format !== undefined) body.output_format = params.output_format;
    return this.request<CreateRunResponse>('POST', '/api/v1/images', body);
  }

  /** Generate a 4-15s native-audio video clip on MiniMax H3. */
  async generateVideo(params: CreateVideoParams): Promise<CreateRunResponse> {
    const body: Record<string, unknown> = {
      prompt: params.prompt,
      model: params.model ?? 'minimax-h3',
      duration: params.duration ?? 5,
      resolution: params.resolution ?? '768p',
      aspect_ratio: params.aspect_ratio ?? '16:9',
      sound: params.sound ?? true,
      queue_if_busy: Boolean(params.queue_if_busy ?? params.batch),
    };
    if (params.audio_mode !== undefined) body.audio_mode = params.audio_mode;
    if (params.image_url !== undefined) body.image_url = params.image_url;
    if (params.end_image_url !== undefined) body.end_image_url = params.end_image_url;
    if (params.reference_image_urls?.length) body.reference_image_urls = params.reference_image_urls;
    if (params.first_frame_lock !== undefined) body.first_frame_lock = params.first_frame_lock;
    if (params.prompt_optimization !== undefined) body.prompt_optimization = params.prompt_optimization;
    if (params.negative_prompt !== undefined) body.negative_prompt = params.negative_prompt;
    return this.request<CreateRunResponse>('POST', '/api/v1/videos', body);
  }

  /** List recent image and video runs in your library. */
  async listRuns(params: ListRunsParams = {}): Promise<ListRunsResponse> {
    const qs = new URLSearchParams();
    if (params.media_type) qs.set('media_type', params.media_type);
    if (params.status) qs.set('status', params.status);
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    if (params.page !== undefined) qs.set('page', String(params.page));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<ListRunsResponse>('GET', `/api/v1/runs${suffix}`);
  }

  /** Poll run status and fetch clean unwatermarked output URLs. */
  async getRun(runId: string): Promise<RunStatusResponse> {
    return this.request<RunStatusResponse>('GET', `/api/v1/runs/${encodeURIComponent(runId)}`);
  }

  /** Backward-compatible alias for getRun(). */
  async queryRun(taskId: string): Promise<RunStatusResponse> {
    return this.getRun(taskId);
  }

  /** Hide a completed or failed run from your library. */
  async deleteRun(runId: string): Promise<{ id: string; deleted: true }> {
    return this.request<{ id: string; deleted: true }>('DELETE', `/api/v1/runs/${encodeURIComponent(runId)}`);
  }

  /** Inspect active video batch queue state. */
  async getBatch(batchId?: string): Promise<BatchQueueResponse> {
    const suffix = batchId ? `?batch_id=${encodeURIComponent(batchId)}` : '';
    return this.request<BatchQueueResponse>('GET', `/api/v1/batch${suffix}`);
  }

  /** Cancel a queued video run before rendering starts. */
  async cancelBatchRun(runId: string): Promise<{ id: string; cancelled: true }> {
    return this.request<{ id: string; cancelled: true }>('DELETE', `/api/v1/batch/${encodeURIComponent(runId)}`);
  }

  /** Request a presigned R2 PUT URL for a local JPG, PNG, or WebP photo (up to 10 MB). */
  async presignUpload(
    contentType: 'image/jpeg' | 'image/png' | 'image/webp',
    size: number,
  ): Promise<PresignUploadResponse> {
    return this.request<PresignUploadResponse>('POST', '/api/v1/uploads/presign', {
      content_type: contentType,
      size,
    });
  }

  /** Backward-compatible alias for presignUpload(). */
  async presignImageUpload(
    contentType: 'image/jpeg' | 'image/png' | 'image/webp',
    size: number,
  ): Promise<PresignUploadResponse> {
    return this.presignUpload(contentType, size);
  }

  /** Upload a base64 or data-URL image (up to 8 MB raw bytes) directly to Luroa CDN. */
  async inlineUpload(dataBase64: string): Promise<InlineUploadResponse> {
    return this.request<InlineUploadResponse>('POST', '/api/v1/uploads/inline', {
      data_base64: dataBase64,
    });
  }
}
