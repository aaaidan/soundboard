interface AudioSessionNavigator {
    audioSession?: { type: string };
}

/**
 * - `idle`: audio is not running; it can only be (re)started by a user tap.
 * - `loading`: the context is starting and sounds are being decoded.
 * - `ready`: sounds can be played.
 */
export type Status = "idle" | "loading" | "ready";

export interface SoundboardState {
    status: Status;
    playing: ReadonlySet<string>;
}

/**
 * Framework-free audio model. Plays at most one sound at a time, and drops
 * back to `idle` whenever the browser stops the AudioContext, returning to
 * `ready` if it starts running again.
 *
 * `start` must be called from a user gesture handler such as `click`. It is
 * also how an interrupted board is resumed. Compatible with React's
 * `useSyncExternalStore` via `subscribe` and `getState`.
 */
export class Soundboard {
    private context?: AudioContext;
    private readonly buffers = new Map<string, AudioBuffer>();
    private readonly sources = new Map<string, AudioBufferSourceNode>();
    private readonly listeners = new Set<() => void>();
    private state: SoundboardState = { status: "idle", playing: new Set() };

    constructor(private readonly urls: string[]) {
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden && this.state.status === "ready") {
                void this.refresh();
            }
        });
    }

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => void this.listeners.delete(listener);
    };

    getState = () => this.state;

    async start() {
        if (this.state.status === "loading") return;
        const context = (this.context ??= this.createContext());
        this.update({ status: "loading" });
        try {
            await Promise.all([context.resume(), this.load(context)]);
        } catch (error) {
            console.error(error);
        }
        this.update({
            status: context.state === "running" ? "ready" : "idle",
        });
    }

    /** Starts the sound from the beginning, or stops it if it is playing. */
    toggle(url: string) {
        const context = this.context;
        const buffer = this.buffers.get(url);
        if (this.state.status !== "ready" || !context || !buffer) return;

        const wasPlaying = this.sources.has(url);
        this.stopAll();
        if (wasPlaying) return;

        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = () => {
            if (this.sources.get(url) !== source) return;
            this.sources.delete(url);
            this.publishPlaying();
        };
        this.sources.set(url, source);
        source.start();
        this.publishPlaying();
    }

    /**
     * iOS can leave a context reporting `running` with a frozen clock after
     * the page was hidden. Cycling it through suspended is a workaround that
     * seems to revive it, at least on iOS 27.2.1.
     */
    private async refresh() {
        this.stopAll();
        try {
            await this.context?.suspend();
            await this.context?.resume();
        } catch (error) {
            console.error(error);
        }
    }

    private createContext() {
        // Lets iOS play Web Audio even when the silent switch is on.
        const { audioSession } = navigator as AudioSessionNavigator;
        if (audioSession) audioSession.type = "playback";

        const context = new AudioContext();
        context.onstatechange = () => {
            if (context.state === "running") {
                if (this.buffers.size === this.urls.length) {
                    this.update({ status: "ready" });
                }
                return;
            }
            this.stopAll();
            this.update({ status: "idle" });
        };
        return context;
    }

    private async load(context: AudioContext) {
        await Promise.all(
            this.urls
                .filter((url) => !this.buffers.has(url))
                .map(async (url) => {
                    const response = await fetch(url);
                    const data = await response.arrayBuffer();
                    this.buffers.set(url, await context.decodeAudioData(data));
                }),
        );
    }

    private stopAll() {
        const stopped = [...this.sources.values()];
        this.sources.clear();
        stopped.forEach((source) => source.stop());
        this.publishPlaying();
    }

    private publishPlaying() {
        this.update({ playing: new Set(this.sources.keys()) });
    }

    private update(patch: Partial<SoundboardState>) {
        this.state = { ...this.state, ...patch };
        this.listeners.forEach((listener) => listener());
    }
}
