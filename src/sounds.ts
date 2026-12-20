import { Soundboard } from "./Soundboard";
import alarm from "./sounds/alarm.wav";
import bell from "./sounds/bell.wav";
import horn from "./sounds/horn.wav";
import siren from "./sounds/siren.wav";

export interface Sound {
    label: string;
    url: string;
    color: string;
}

export const sounds: Sound[] = [
    { label: "School Bell", url: bell, color: "#e53935" },
    { label: "Fire Alarm", url: alarm, color: "#1e88e5" },
    { label: "Police Siren", url: siren, color: "#43a047" },
    { label: "Air Horn", url: horn, color: "#fb8c00" },
];

export const soundboard = new Soundboard(sounds.map(({ url }) => url));
