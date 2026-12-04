// ==============================================================================
// VYBE Bhasha: Voice Service (Speech-to-Text & Text-to-Speech)
// Supports all 22 Scheduled Indian Languages + English via:
// 1. Browser Web Speech API (native BCP-47 locale + regional phonetic fallback)
// 2. MediaRecorder Audio Capture for server-side Gemini multimodal transcription
// 3. SpeechSynthesis TTS with async voice matching across Indian locales
// ==============================================================================

import { getLanguage } from "./languages";

export interface SpeechRecognitionResultPayload {
  transcript: string;
  isFinal: boolean;
  localeUsed?: string;
}

export class BhashaVoiceService {
  private recognition: any = null;
  private isListeningState: boolean = false;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private activeStream: MediaStream | null = null;

  private getRecognitionCtor() {
    if (typeof window === "undefined") return null;
    return (
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition ||
      null
    );
  }

  public isSTTSupported(langCode: string): {
    supported: boolean;
    mode: "native" | "fallback" | "recorder" | "unsupported";
    locale: string;
    reason?: string;
  } {
    const lang = getLanguage(langCode);
    const locale = lang.sttLocale || lang.fallbackLocale || "en-IN";
    if (typeof window === "undefined") {
      return { supported: false, mode: "unsupported", locale, reason: "Browser environment unavailable." };
    }

    if (this.getRecognitionCtor()) {
      return {
        supported: true,
        mode: lang.sttLocale ? "native" : "fallback",
        locale,
        reason: lang.sttLocale
          ? undefined
          : `Using regional ${locale} phonetic speech engine for ${lang.name} (${lang.nativeName}).`,
      };
    }

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.mediaDevices?.getUserMedia === "function" &&
      typeof MediaRecorder !== "undefined"
    ) {
      return {
        supported: true,
        mode: "recorder",
        locale,
        reason: `Recording microphone audio for ${lang.name} AI transcription.`,
      };
    }

    return {
      supported: false,
      mode: "unsupported",
      locale,
      reason: "Microphone or Speech Recognition is not supported in this browser. Please use Chrome, Edge, or Safari.",
    };
  }

  public isTTSSupported(langCode: string): {
    supported: boolean;
    locale: string;
    reason?: string;
  } {
    const lang = getLanguage(langCode);
    const locale = lang.ttsLocale || lang.fallbackLocale || "en-IN";

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return {
        supported: false,
        locale,
        reason: "Speech Synthesis is not supported in this browser.",
      };
    }

    return { supported: true, locale };
  }

  public startListening(
    langCode: string,
    onResult: (result: SpeechRecognitionResultPayload) => void,
    onError: (error: string) => void,
    onEnd: () => void
  ): boolean {
    const check = this.isSTTSupported(langCode);
    if (!check.supported) {
      onError(check.reason || "Speech recognition unsupported.");
      return false;
    }

    const Ctor = this.getRecognitionCtor();
    if (!Ctor) {
      return false;
    }

    const lang = getLanguage(langCode);
    const primaryLocale = lang.sttLocale || lang.fallbackLocale || "en-IN";
    const fallbackLocale = lang.fallbackLocale || "en-IN";

    const runWithLocale = (localeToUse: string, allowRetryFallback: boolean): boolean => {
      try {
        this.recognition = new Ctor();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = localeToUse;

        this.recognition.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          onResult({
            transcript: finalTranscript || interimTranscript,
            isFinal: Boolean(finalTranscript),
            localeUsed: localeToUse,
          });
        };

        this.recognition.onerror = (event: any) => {
          if (
            allowRetryFallback &&
            (event.error === "language-not-supported" || event.error === "service-not-allowed") &&
            fallbackLocale !== localeToUse
          ) {
            runWithLocale(fallbackLocale, false);
            return;
          }
          this.isListeningState = false;
          let msg = "Microphone error occurred.";
          if (event.error === "not-allowed") {
            msg = "Microphone access denied. Please allow microphone permissions.";
          } else if (event.error === "no-speech") {
            msg = "No speech detected. Try speaking clearly closer to your mic.";
          } else if (event.error === "network") {
            msg = "Speech service network error. Check internet connection.";
          } else if (event.error === "language-not-supported") {
            msg = `${lang.name} browser speech locale unavailable; try typing or Gemini audio mode.`;
          }
          onError(msg);
        };

        this.recognition.onend = () => {
          this.isListeningState = false;
          onEnd();
        };

        this.recognition.start();
        this.isListeningState = true;
        return true;
      } catch (err: any) {
        this.isListeningState = false;
        onError(err?.message || "Failed to start voice recognition.");
        return false;
      }
    };

    return runWithLocale(primaryLocale, fallbackLocale !== primaryLocale);
  }

  public async startAudioRecording(
    onAudioReady: (blob: Blob, mimeType: string) => void,
    onError: (err: string) => void
  ): Promise<boolean> {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      onError("Audio recording is unavailable in this browser.");
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.activeStream = stream;
      this.audioChunks = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/ogg";
      const recorder = new MediaRecorder(stream, { mimeType });
      this.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.audioChunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(this.audioChunks, { type: mimeType });
        this.cleanupStream();
        if (blob.size > 0) {
          onAudioReady(blob, mimeType);
        }
      };

      recorder.start();
      this.isListeningState = true;
      return true;
    } catch (err: any) {
      this.cleanupStream();
      this.isListeningState = false;
      onError(err?.message || "Microphone access was denied.");
      return false;
    }
  }

  private cleanupStream() {
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((t) => t.stop());
      this.activeStream = null;
    }
  }

  public stopListening(): void {
    if (this.recognition && this.isListeningState) {
      try {
        this.recognition.stop();
      } catch {}
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try {
        this.mediaRecorder.stop();
      } catch {}
    }
    this.cleanupStream();
    this.isListeningState = false;
  }

  private findBestVoice(langCode: string, targetLocale: string): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return null;

    const lang = getLanguage(langCode);
    const candidates = [
      targetLocale.toLowerCase(),
      lang.ttsLocale?.toLowerCase(),
      lang.code.toLowerCase(),
      lang.fallbackLocale.toLowerCase(),
      lang.fallbackLocale.split("-")[0].toLowerCase(),
      "hi-in",
      "en-in",
    ].filter(Boolean) as string[];

    for (const cand of candidates) {
      const exact = voices.find((v) => v.lang.toLowerCase() === cand);
      if (exact) return exact;
      const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(cand.split("-")[0]));
      if (prefix) return prefix;
    }
    return null;
  }

  public speak(
    text: string,
    langCode: string,
    onEnd?: () => void
  ): boolean {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onEnd?.();
      return false;
    }

    try {
      window.speechSynthesis.cancel();

      const cleanText = (text || "")
        .replace(/(\*\*|__)(.*?)\1/g, "$2")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[(.*?)\]\(.*?\)/g, "$1")
        .replace(/#/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 1200);

      if (!cleanText) {
        onEnd?.();
        return false;
      }

      const lang = getLanguage(langCode);
      const targetLocale = lang.ttsLocale || lang.fallbackLocale || "en-IN";
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const matchedVoice = this.findBestVoice(lang.code, targetLocale);

      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang;
      } else {
        utterance.lang = targetLocale;
      }
      utterance.rate = 0.96;

      if (onEnd) {
        utterance.onend = onEnd;
        utterance.onerror = () => onEnd();
      }

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      onEnd?.();
      return false;
    }
  }

  public stopSpeaking(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const bhashaVoice = new BhashaVoiceService();
