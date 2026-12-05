const QUERY_STOP_WORDS = new Set([
    "a",
    "about",
    "all",
    "an",
    "bring",
    "called",
    "find",
    "for",
    "go",
    "me",
    "named",
    "open",
    "order",
    "please",
    "pull",
    "request",
    "search",
    "show",
    "take",
    "the",
    "ticket",
    "to",
    "up",
    "view",
]);
function normalize(value) {
    return value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
function meaningfulTokens(value) {
    return normalize(value)
        .split(" ")
        .filter((token) => token && !QUERY_STOP_WORDS.has(token));
}
function isWithinOneEdit(left, right) {
    if (left === right)
        return true;
    if (Math.abs(left.length - right.length) > 1)
        return false;
    let leftIndex = 0;
    let rightIndex = 0;
    let edits = 0;
    while (leftIndex < left.length && rightIndex < right.length) {
        if (left[leftIndex] === right[rightIndex]) {
            leftIndex += 1;
            rightIndex += 1;
            continue;
        }
        edits += 1;
        if (edits > 1)
            return false;
        if (left.length > right.length)
            leftIndex += 1;
        else if (right.length > left.length)
            rightIndex += 1;
        else {
            leftIndex += 1;
            rightIndex += 1;
        }
    }
    return edits + Number(leftIndex < left.length || rightIndex < right.length) <= 1;
}
function requestFields(ticket) {
    return [
        [ticket.id, 720],
        [ticket.equipmentName, 360],
        [ticket.title, 340],
        [ticket.assetTag, 320],
        [ticket.location, 220],
        [ticket.description, 180],
        [ticket.category, 100],
        [ticket.assignedTo, 90],
    ];
}
export function rankRequestMatches(tickets, rawQuery) {
    const query = normalize(rawQuery);
    const queryTokens = meaningfulTokens(rawQuery);
    if (!query || queryTokens.length === 0)
        return [];
    return tickets
        .map((ticket) => {
        const fields = requestFields(ticket).map(([value, weight]) => ({
            value: normalize(value),
            weight,
        }));
        const words = fields
            .flatMap((field) => field.value.split(" "))
            .filter(Boolean);
        let score = 0;
        let phraseMatch = false;
        for (const field of fields) {
            if (!field.value)
                continue;
            if (field.value === query) {
                score += field.weight + 180;
                phraseMatch = true;
            }
            else if (field.value.includes(query)) {
                score += field.weight;
                phraseMatch = true;
            }
        }
        for (const token of queryTokens) {
            if (words.includes(token)) {
                score += 45;
                continue;
            }
            if (token.length >= 4 &&
                words.some((word) => word.includes(token) || token.includes(word))) {
                score += 28;
                continue;
            }
            if (token.length >= 5 &&
                words.some((word) => isWithinOneEdit(token, word))) {
                score += 18;
                continue;
            }
            return null;
        }
        return phraseMatch || score > 0 ? { ticket, score } : null;
    })
        .filter((match) => Boolean(match))
        .sort((left, right) => right.score - left.score);
}
