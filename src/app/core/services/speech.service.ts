import {
  Injectable,
} from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SpeechService {
  private readonly synthesis:
    SpeechSynthesis | null =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
        ? window.speechSynthesis
        : null;

  private currentAudio:
    HTMLAudioElement | null = null;

  async play(
    text: string,
    assetUrl?: string,
    slow = false
  ): Promise<void> {
    this.stop();

    if (assetUrl) {
      try {
        await this.playAudioFile(
          assetUrl,
          slow
        );

        return;
      } catch (error) {
        console.warn(
          `No se pudo reproducir el archivo: ${assetUrl}`,
          error
        );
      }
    }

    await this.speakWithSystemVoice(
      text,
      slow
    );
  }

  private playAudioFile(
    assetUrl: string,
    slow: boolean
  ): Promise<void> {
    return new Promise(
      (
        resolve,
        reject
      ) => {
        const audio =
          new Audio(assetUrl);

        this.currentAudio = audio;

        audio.preload = 'auto';

        audio.playbackRate =
          slow ? 0.55 : 1;

        let completed = false;

        const finish = (): void => {
          if (completed) {
            return;
          }

          completed = true;

          audio.onended = null;
          audio.onerror = null;

          if (
            this.currentAudio === audio
          ) {
            this.currentAudio = null;
          }

          resolve();
        };

        const fail = (): void => {
          if (completed) {
            return;
          }

          completed = true;

          audio.onended = null;
          audio.onerror = null;

          if (
            this.currentAudio === audio
          ) {
            this.currentAudio = null;
          }

          reject(
            new Error(
              `Archivo de audio no encontrado: ${assetUrl}`
            )
          );
        };

        audio.onended = finish;
        audio.onerror = fail;

        audio
          .play()
          .catch(fail);
      }
    );
  }

  private async speakWithSystemVoice(
    text: string,
    slow: boolean
  ): Promise<void> {
    if (
      !this.synthesis ||
      typeof SpeechSynthesisUtterance ===
        'undefined'
    ) {
      throw new Error(
        'El dispositivo no admite síntesis de voz.'
      );
    }

    const voices =
      await this.loadVoices();

    const chineseVoice =
      voices.find(
        (voice) =>
          voice.lang
            .toLowerCase()
            .startsWith('zh-cn')
      ) ??
      voices.find(
        (voice) =>
          voice.lang
            .toLowerCase()
            .startsWith('zh')
      );

    if (!chineseVoice) {
      throw new Error(
        'No existe una voz china instalada y tampoco se encontró el archivo MP3.'
      );
    }

    return new Promise(
      (
        resolve,
        reject
      ) => {
        const utterance =
          new SpeechSynthesisUtterance(
            text
          );

        utterance.lang =
          chineseVoice.lang;

        utterance.voice =
          chineseVoice;

        utterance.rate =
          slow ? 0.55 : 0.82;

        utterance.pitch = 1;
        utterance.volume = 1;

        utterance.onend = () => {
          resolve();
        };

        utterance.onerror = (
          event
        ) => {
          reject(
            new Error(
              `No se pudo generar la voz: ${event.error}`
            )
          );
        };

        this.synthesis?.cancel();
        this.synthesis?.speak(
          utterance
        );

        this.synthesis?.resume();
      }
    );
  }


  private async loadVoices():
    Promise<SpeechSynthesisVoice[]> {
    if (!this.synthesis) {
      return [];
    }

    const currentVoices =
      this.synthesis.getVoices();

    if (currentVoices.length > 0) {
      return currentVoices;
    }

    await new Promise<void>(
      (resolve) => {
        let resolved = false;

        const finish = (): void => {
          if (resolved) {
            return;
          }

          resolved = true;

          this.synthesis
            ?.removeEventListener(
              'voiceschanged',
              finish
            );

          resolve();
        };

        this.synthesis?.addEventListener(
          'voiceschanged',
          finish
        );

        window.setTimeout(
          finish,
          1800
        );
      }
    );

    return this.synthesis.getVoices();
  }

  stop(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }

    this.synthesis?.cancel();
  }
}