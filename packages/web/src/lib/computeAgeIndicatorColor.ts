import type { Bookmark } from "@taim/server/rpc";

const DAY_MS = 1000 * 60 * 60 * 24;
const CLICK_DECAY_DAYS = 2;

type RGB = [number, number, number];

type StopItem = {
    days: number;
    color: string;
    rgb?: RGB;
};

const stops: StopItem[] = [
    { days: 0, color: "--age-fresh-rgb" },
    { days: 7, color: "--age-aging-rgb" },
    { days: 30, color: "--age-stale-rgb" },
    { days: 60, color: "--age-very-stale-rgb" },
    { days: 90, color: "--age-ancient-rgb" },
];

export function computeAgeIndicatorColor({
    createdAt,
    lastClickedAt,
}: Pick<Bookmark, "createdAt" | "lastClickedAt">): string {
    const now = Date.now();

    if (stops[0].rgb === undefined) {
        const styles = getComputedStyle(document.documentElement);
        const colors = stops.map(stop =>
            styles.getPropertyValue(stop.color).trim().split(/\s+/).map(Number),
        ) as RGB[];

        stops.forEach((item, idx) => (item.rgb = colors[idx]));
    }

    const oldestAge = stops[stops.length - 1].days;
    const ageDays = Math.min(
        oldestAge,
        Math.max(0, (now - Date.parse(createdAt)) / DAY_MS),
    );
    const daysSinceClick = Math.max(
        0,
        (now - Date.parse(lastClickedAt)) / DAY_MS,
    );
    const freshness = Number.isFinite(daysSinceClick)
        ? Math.exp(-daysSinceClick / CLICK_DECAY_DAYS)
        : 0;

    const effectiveAge = ageDays * (1 - freshness);
    let ageColor = stops[stops.length - 1].rgb!;
    for (let index = 1; index < stops.length; index++) {
        const previous = stops[index - 1];
        const next = stops[index];
        if (effectiveAge <= next.days) {
            const progress =
                (effectiveAge - previous.days) / (next.days - previous.days);
            ageColor = blend(
                stops[index - 1].rgb!,
                stops[index].rgb!,
                progress,
            );
            break;
        }
    }

    return `rgb(${ageColor.map(Math.round).join(" ")})`;
}

function blend(from: RGB, to: RGB, weight: number): RGB {
    return from.map(
        (channel, index) => channel + (to[index] - channel) * weight,
    ) as RGB;
}
