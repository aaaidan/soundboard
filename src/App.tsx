import { useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import { Splash } from "./Splash";
import { UpdateBanner } from "./UpdateBanner";
import { soundboard, sounds } from "./sounds";

export function App() {
    const { status, playing } = useSyncExternalStore(
        soundboard.subscribe,
        soundboard.getState,
    );

    return (
        <div className="app">
            <UpdateBanner />
            {status === "ready" ? (
                <Board playing={playing} />
            ) : (
                <Splash
                    loading={status === "loading"}
                    onStart={() => void soundboard.start()}
                />
            )}
        </div>
    );
}

function Board({ playing }: { playing: ReadonlySet<string> }) {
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
