
import * as chrono from "chrono-node";

const TIME_ZONE = "Africa/Lagos";
const WEEKDAYS = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const ORDINALS = {
  first: 1,
  "1st": 1,
  second: 2,
  "2nd": 2,
  third: 3,
  "3rd": 3,
  fourth: 4,
  "4th": 4,
};

function getTodayInLagos() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function formatDateInLagos(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function makeDate(year, month, day) {
  return new Date(Date.UTC(year, month, day, 12));
}

function getOrdinalWeekdayDate(expression, today) {
  const match = expression.match(
    /^(first|1st|second|2nd|third|3rd|fourth|4th|last)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s+(?:of|in)\s+(next month|january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(\d{4}))?$/i
  );

  if (!match) return null;

  const [, ordinalText, weekdayText, monthText, suppliedYear] = match;

  const todayDate = new Date(`${today}T12:00:00Z`);
  const currentYear = todayDate.getUTCFullYear();
  const currentMonth = todayDate.getUTCMonth();

  let year;
  let month;

  if (monthText.toLowerCase() === "next month") {
    const nextMonth = makeDate(currentYear, currentMonth + 1, 1);
    year = nextMonth.getUTCFullYear();
    month = nextMonth.getUTCMonth();
  } else {
    const monthNames = [
      "january", "february", "march", "april",
      "may", "june", "july", "august",
      "september", "october", "november", "december",
    ];

    month = monthNames.indexOf(monthText.toLowerCase());
    year = suppliedYear ? Number(suppliedYear) : currentYear;

    if (!suppliedYear && month < currentMonth) {
      year += 1;
    }
  }

  const weekday = WEEKDAYS[weekdayText.toLowerCase()];
  let day;

  if (ordinalText.toLowerCase() === "last") {
    const lastDay = new Date(Date.UTC(year, month + 1, 0));
    const difference =
      (lastDay.getUTCDay() - weekday + 7) % 7;

    day = lastDay.getUTCDate() - difference;
  } else {
    const ordinal = ORDINALS[ordinalText.toLowerCase()];
    const firstDay = new Date(Date.UTC(year, month, 1));
    const difference =
      (weekday - firstDay.getUTCDay() + 7) % 7;

    day = 1 + difference + (ordinal - 1) * 7;
  }

  const result = makeDate(year, month, day);

  // If the year wasn't specified, use the next occurrence
  // when this year's selected weekday has already passed.
  if (!suppliedYear && formatDateInLagos(result) < today) {
    return getOrdinalWeekdayDate(
      `${ordinalText} ${weekdayText} in ${monthText} ${year + 1}`,
      today
    );
  }

  return formatDateInLagos(result);
}

export function resolveFlightDateExpression(expression) {
  if (typeof expression !== "string" || !expression.trim()) {
    return {
      success: false,
      reason: "missing",
    };
  }

  const cleanExpression = expression.trim();
  const today = getTodayInLagos();

  let resolvedDate = null;

  // Handle ordinal weekdays such as:
  // "first Sunday of next month"
  // "last Monday in January"
  resolvedDate = getOrdinalWeekdayDate(cleanExpression, today);

  // Handle other natural-language dates.
  if (!resolvedDate) {
    const referenceDate = new Date(`${today}T12:00:00+01:00`);

    const results = chrono.parse(cleanExpression, referenceDate, {
      forwardDate: true,
      timezone: 60,
    });

    if (results.length > 0) {
      resolvedDate = formatDateInLagos(results[0].start.date());
    }
  }

  if (!resolvedDate) {
    return {
      success: false,
      reason: "unrecognized",
    };
  }

  if (resolvedDate < today) {
    return {
      success: false,
      reason: "past",
      date: resolvedDate,
    };
  }

  return {
    success: true,
    date: resolvedDate,
  };
}
