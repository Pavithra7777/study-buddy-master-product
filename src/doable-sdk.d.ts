declare module '@doable/sdk' {
  export interface DoableClient {
    integrations: {
      run(integrationId: string, actionName: string, params?: Record<string, unknown>): Promise<{
        success: boolean;
        data: unknown;
        error: { code: string; message: string } | null;
      }>;
    };
    voice: {
      speak(text: string, options?: { voice?: string }): Promise<void>;
      stopSpeaking(): void;
      listen(): Promise<{ text: string }>;
      isElevenLabsAvailable(): Promise<boolean>;
    };
    mcp: {
      list(): Promise<unknown[]>;
      call(toolName: string, params?: Record<string, unknown>): Promise<{
        success: boolean;
        data: unknown;
      }>;
    };
  }

  export function createDoableClient(config?: { apiKey?: string }): DoableClient;
}
