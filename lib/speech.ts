"use client";

export interface SpeechPrefs {
  enabled: boolean;
  rate: number;
}

const PREFS_KEY = "artable_speech_prefs";

export function loadSpeechPrefs(): SpeechPrefs {
  if (typeof window === "undefined") return { enabled: true, rate: 1 };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { enabled: true, rate: 1 };
    const parsed = JSON.parse(raw) as Partial<SpeechPrefs>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
      rate:
        typeof parsed.rate === "number"
          ? Math.max(0.7, Math.min(1.5, parsed.rate))
          : 1,
    };
  } catch {
    return { enabled: true, rate: 1 };
  }
}

export function saveSpeechPrefs(prefs: SpeechPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function speakText(text: string, prefs: SpeechPrefs) {
  if (typeof window === "undefined" || !prefs.enabled || !text) return;
  if (!("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = prefs.rate;
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore synthesis errors
  }
}

export function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export interface RecognitionHandle {
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function startVoiceRecognition(callbacks: {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): RecognitionHandle | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onError("Voice input requires Chrome or Edge. You can type commands instead.");
    return null;
  }

  try {
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;

    let finalSent = false;

    rec.onresult = (event) => {
      let interim = "";
      let finalStr = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalStr += res[0].transcript;
        } else {
          interim += res[0].transcript;
        }
      }
      if (interim) callbacks.onInterim(interim.trim());
      if (finalStr && !finalSent) {
        finalSent = true;
        callbacks.onFinal(finalStr.trim());
      }
    };

    rec.onerror = (event) => {
      if (event.error === "no-speech") {
        callbacks.onError("No speech detected. Try speaking again or type a command.");
      } else if (event.error === "not-allowed") {
        callbacks.onError("Microphone permission denied. Allow mic access or type commands.");
      } else if (event.error !== "aborted") {
        callbacks.onError(`Voice error (${event.error}). You can type your command instead.`);
      }
    };

    rec.onend = () => callbacks.onEnd();
    rec.start();
    return {
      stop: () => {
        try {
          rec.stop();
        } catch {
          // Ignore
        }
      },
    };
  } catch {
    callbacks.onError("Could not start microphone. Try typing your command.");
    return null;
  }
}
