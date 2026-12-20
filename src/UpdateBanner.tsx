import { useRegisterSW } from "virtual:pwa-register/react";

/** Offers to reload once a new version has been downloaded. */
export function UpdateBanner() {
    const {
        needRefresh: [needRefresh],
        updateServiceWorker,
    } = useRegisterSW({ immediate: true });

    if (!needRefresh) return null;
    return (
        <button className="update" onClick={() => void updateServiceWorker()}>
            Update available. Tap to reload.
        </button>
    );
}
