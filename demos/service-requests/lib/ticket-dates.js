export function formatDate(value) {
    return new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(new Date(value));
}
export function completionDateLabel(resolvedAt) {
    // A missing completion timestamp must not be replaced by today's date,
    // the reporting date, or the last time someone edited the request.
    if (!resolvedAt || !Number.isFinite(Date.parse(resolvedAt))) {
        return "Not recorded";
    }
    return formatDate(resolvedAt);
}
