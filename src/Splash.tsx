interface SplashProps {
    loading: boolean;
    onStart: () => void;
}

export function Splash({ loading, onStart }: SplashProps) {
    return (
        <main className="splash">
            <button className="start" disabled={loading} onClick={onStart}>
                {loading ? "Loading…" : "Tap to start"}
            </button>
        </main>
    );
}
