export const LANES = ["detox-android", "maestro-android"] as const;
export type Lane = (typeof LANES)[number];
/** Pull requests run Detox. Main and release branches also run Maestro. */
export const PR_LANES: readonly Lane[] = ["detox-android"];
export const SHA = /^[0-9a-f]{40}$/;
export const PR_NUMBER = /^[1-9][0-9]{0,6}$/;
export const TRUSTED = /^(?:main|release-[0-9]+\.[0-9]+)$/;
export const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
export const SERVER_IMAGE =
    /^((docker\.io|index\.docker\.io)\/)?(mattermost|mattermostdevelopment)\/mattermost-enterprise(-fips)?-edition:[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/;

export interface Pull {
    number?: number;
    state?: string;
    changed_files?: number | null;
    head?: { sha?: string; ref?: string; repo?: { full_name?: string | null } | null };
    base?: { ref?: string };
}

export function isLane(name: string): name is Lane {
    return (LANES as readonly string[]).includes(name);
}

/** The first lane token start should refuse, including an empty one from a trailing comma. */
export function firstBadLane(raw: string): string | undefined {
    for (const name of raw.split(",")) {
        if (!isLane(name)) return name;
    }
    return undefined;
}

export type Device = { avd: string; apiLevel: string };

const PIXEL: Device = { avd: "detox_pixel_8", apiLevel: "35" };

/** The Android virtual device used by each lane. */
export const LANE_DEVICE: Record<Lane, Device> = {
    "detox-android": PIXEL,
    "maestro-android": PIXEL,
};

const slug = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

/** For example, pixel-8-api-35. */
export function deviceSlug(device: Device): string {
    return `${slug(device.avd.replace(/^detox_/, ""))}-api-${device.apiLevel}`;
}

/** The device a lane's status description names: "Pixel 8 (API 35)". */
export function deviceName(lane: Lane): string {
    const device = LANE_DEVICE[lane];
    const model = device.avd.replace(/^detox_/, "").replace(/_/g, " ");
    return `${model.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())} (API ${device.apiLevel})`;
}

/** Lane and device, for a commit status description. The context stays laneContext. */
export function laneLabel(lane: Lane): string {
    return `${lane}, ${deviceName(lane)}`;
}

/** The lane's required commit status. */
export function laneContext(lane: Lane): string {
    return `e2e-test/${lane}`;
}

/** The template inputs that pick the lane's device. */
export function deviceInputs(lane: Lane): Record<string, string> {
    const device = LANE_DEVICE[lane];
    return { android_avd_name: device.avd, android_api_level: device.apiLevel };
}

export function repoPath(repo: string): string {
    const [owner, name] = repo.split("/");
    if (!owner || !name || repo.split("/").length !== 2)
        throw new Error("refusing to call GitHub without a repository");
    return `${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
}
