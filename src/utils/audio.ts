export function base64ToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

export function downloadAudioFile(blobUrlOrBase64: string, filename: string, isBase64 = false) {
  let url = blobUrlOrBase64;
  let isCreated = false;

  if (isBase64) {
    const blob = base64ToBlob(blobUrlOrBase64, 'audio/wav');
    url = URL.createObjectURL(blob);
    isCreated = true;
  }

  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.wav') ? filename : `${filename}.wav`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (isCreated) {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

export function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function estimateSpeechDuration(text: string, wordsPerMinute = 150): { minutes: number; seconds: number; totalSeconds: number } {
  if (!text || !text.trim()) return { minutes: 0, seconds: 0, totalSeconds: 0 };
  const words = text.trim().split(/\s+/).length;
  const totalSeconds = Math.max(1, Math.round((words / wordsPerMinute) * 60));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return { minutes, seconds, totalSeconds };
}

// Browser Web Speech API helper
export function getBrowserVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }

    let voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }

    const handler = () => {
      voices = window.speechSynthesis.getVoices();
      resolve(voices);
      window.speechSynthesis.removeEventListener('voiceschanged', handler);
    };

    window.speechSynthesis.addEventListener('voiceschanged', handler);
    // Timeout fallback in case voiceschanged event doesn't fire
    setTimeout(() => {
      resolve(window.speechSynthesis.getVoices());
    }, 500);
  });
}
