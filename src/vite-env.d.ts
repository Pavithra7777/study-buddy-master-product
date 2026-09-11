
// Fix for SDK type issue
declare module '@doable/sdk' {
  interface DoableClient {
    voice: {
      speak(text: string, options?: { voice?: string }): Promise<void>;
      stopSpeaking(): void;
      listen(): Promise<{ text: string }>;
      isElevenLabsAvailable(): Promise<boolean>;
    };
  }
}
