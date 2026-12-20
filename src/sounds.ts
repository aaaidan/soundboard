import { Soundboard } from "./Soundboard";
import fireAlarm from "./sounds/fire-alarm.wav";
import schoolBell from "./sounds/school-bell.wav";
import airhorn from "./sounds/airhorn.wav";
import policeSiren from "./sounds/police-siren.wav";

export interface Sound {
    label: string;
    url: string;
    color: string;
}

export const sounds: Sound[] = [
    { label: "School Bell", url: schoolBell, color: "#e53935" },
    { label: "Fire Alarm", url: fireAlarm, color: "#1e88e5" },
    { label: "Police Siren", url: policeSiren, color: "#43a047" },
    { label: "Air Horn", url: airhorn, color: "#fb8c00" },
];

export const soundboard = new Soundboard(sounds.map(({ url }) => url));
