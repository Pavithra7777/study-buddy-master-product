import { createDoableClient } from "@doable/sdk";

const doable = createDoableClient();

export async function speak(text: string): Promise<void> {
  await doable.voice.speak(text);
}

export async function stopSpeaking(): Promise<void> {
  doable.voice.stopSpeaking();
}

export async function listen(): Promise<string> {
  try {
    const { text } = await doable.voice.listen();
    return text;
  } catch {
    return "";
  }
}

export async function isVoiceAvailable(): Promise<boolean> {
  try {
    return await doable.voice.isElevenLabsAvailable();
  } catch {
    return false;
  }
}
