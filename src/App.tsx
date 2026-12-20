import { useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import { Splash } from "./Splash";
import { soundboard, sounds } from "./sounds";

export function App() {
    const { status, playing } = useSyncExternalStore(
        soundboard.subscribe,
        soundboard.getState,
    );

    if (status !== "ready") {
        return (
            <Splash
                loading={status === "loading"}
                onStart={() => void soundboard.start()}
            />
        );
    }

    return (
        <main className="grid">
            {sounds.map(({ label, url, color }) => (
                <button
                    key={url}
                    className="pad"
                    data-playing={playing.has(url)}
                    style={{ "--color": color } as CSSProperties}
                    onPointerDown={() => soundboard.toggle(url)}
                >
                    {label}
                </button>
            ))}
        </main>
    );
}
