import type { CSSProperties } from "react";
import { sounds } from "./sounds";
import { useSoundboard } from "./useSoundboard";

export function App() {
    const { playing, toggle } = useSoundboard(sounds);

    return (
        <main className="grid">
            {sounds.map(({ label, url, color }) => (
                <button
                    key={url}
                    className="pad"
                    data-playing={playing.has(url)}
                    style={{ "--color": color } as CSSProperties}
                    onPointerDown={() => toggle(url)}
                >
                    {label}
                </button>
            ))}
        </main>
    );
}
