const DAY_NAMES = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];

function parseDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date.toISOString().slice(0, 10) === value ? date : null;
}

function getToday() {
    const now = new Date();

    return new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
    ));
}

function addMonths(date, months) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    const targetMonth = new Date(Date.UTC(year, month + months, 1));
    const lastDay = new Date(
        Date.UTC(targetMonth.getUTCFullYear(), targetMonth.getUTCMonth() + 1, 0)
    ).getUTCDate();

    targetMonth.setUTCDate(Math.min(day, lastDay));

    return targetMonth;
}

function getDayName(date) {
    return DAY_NAMES[date.getUTCDay()];
}

function formatDate(date) {
    return date.toISOString().slice(0, 10);
}

module.exports = {
    parseDate,
    getToday,
    addMonths,
    getDayName,
    formatDate
};
