import { useCallback, useEffect, useRef, useState } from "react";
import type { Sound } from "./sounds";

interface AudioSessionNavigator {
    audioSession?: { type: string };
}

/**
 * Decodes every sound up front and exposes a toggle: pressing a sound stops
 * any other and starts it from the beginning, and pressing it while playing
 * stops it.
 */
export function useSoundboard(sounds: Sound[]) {
    const context = useRef<AudioContext>(null);
    const buffers = useRef(new Map<string, AudioBuffer>());
    const sources = useRef(new Map<string, AudioBufferSourceNode>());
    const [playing, setPlaying] = useState<ReadonlySet<string>>(new Set());

    useEffect(() => {
        // Lets iOS play Web Audio even when the silent switch is on.
        const { audioSession } = navigator as AudioSessionNavigator;
        if (audioSession) audioSession.type = "playback";

        const audio = new AudioContext();
        context.current = audio;
        // iOS only lets audio start from a completed tap, not from pointerdown.
        const unlock = () => void audio.resume();
        window.addEventListener("pointerup", unlock, { once: true });
        let cancelled = false;
        sounds.forEach(async ({ url }) => {
            const response = await fetch(url);
            const buffer = await audio.decodeAudioData(
                await response.arrayBuffer(),
            );
            if (!cancelled) buffers.current.set(url, buffer);
        });
        const active = sources.current;
        return () => {
            cancelled = true;
            window.removeEventListener("pointerup", unlock);
            active.forEach((source) => source.stop());
            active.clear();
            void audio.close();
        };
    }, [sounds]);

    const toggle = useCallback((url: string) => {
        const audio = context.current;
        const buffer = buffers.current.get(url);
        if (!audio || !buffer) return;

        const wasPlaying = sources.current.has(url);
        sources.current.forEach((source) => source.stop());
        if (wasPlaying) return;

        void audio.resume();
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.connect(audio.destination);
        source.onended = () => {
            sources.current.delete(url);
            setPlaying((current) => {
                const next = new Set(current);
                next.delete(url);
                return next;
            });
        };
        sources.current.set(url, source);
        setPlaying((current) => new Set(current).add(url));
        source.start();
    }, []);

    return { playing, toggle };
}
