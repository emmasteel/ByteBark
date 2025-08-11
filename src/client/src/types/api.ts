export interface DemoDataRequest {
  prompt: string;
  count: number;
}

export interface DemoDataResponse {
  success: boolean;
  data: any[];
  metadata: {
    prompt: string;
    count: number;
    generatedAt: string;
    model: string;
  };
}

export interface ApiError {
  error: string;
  message: string;
}