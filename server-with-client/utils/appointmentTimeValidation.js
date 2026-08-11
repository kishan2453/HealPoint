/**
 * Real-world appointment time validation utilities.
 * Shared between the user booking flow, doctor panel, and hospital admin.
 * Uses the server's current time — the single source of truth.
 */

// Parse "DD-MM-YYYY" into a Date at local midnight
export const parseSlotDate = (slotDate) => {
  const [day, month, year] = String(slotDate || "")
    .split("-")
    .map(Number);
  if (!day || !month || !year) return null;
  const date = new Date(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
};

// Parse "HH:MM AM/PM" into { hour, minute }
export const parseSlotTime = (slotTime) => {
  const match = String(slotTime || "").match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour !== 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return { hour, minute };
};

// Combine slot date + time into a full Date object
export const combineSlotDateTime = (slotDate, slotTime) => {
  const date = parseSlotDate(slotDate);
  const time = parseSlotTime(slotTime);
  if (!date || !time) return null;
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    time.hour,
    time.minute,
    0,
    0,
  );
};

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

// Get today's date string "DD-MM-YYYY"
export const todayString = (date = new Date()) => {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${date.getFullYear()}`;
};

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * Validate an appointment slot against:
 *  - date format
 *  - time format
 *  - past date
 *  - past time on today's date
 *  - doctor weekly schedule
 *  - doctor leave dates / holidays
 *  - doctor per-date time slots
 *
 * Returns an error message string, or null if the slot is valid.
 */
export const validateSlotTime = ({
  slotDate,
  slotTime,
  doctor,
  now = new Date(),
}) => {
  // Format checks
  if (!/^\d{2}-\d{2}-\d{4}$/.test(String(slotDate || ""))) {
    return "Please select a valid appointment date";
  }
  if (
    !/^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i.test(String(slotTime || ""))
  ) {
    return "Please select a valid appointment time";
  }

  const slotDateTime = combineSlotDateTime(slotDate, slotTime);
  if (!slotDateTime) return "Please select a valid appointment date and time";

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const slotDay = new Date(slotDateTime);
  slotDay.setHours(0, 0, 0, 0);

  // Past date
  if (slotDay < today) {
    return "Past dates cannot be booked. Please select today or a future date.";
  }

  // Today — only future slots
  if (isSameDay(slotDay, today)) {
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const slotMinutes =
      slotDateTime.getHours() * 60 + slotDateTime.getMinutes();
    if (slotMinutes <= nowMinutes) {
      return "This time slot is already past. Please select a future time.";
    }
  }

  // Doctor weekly schedule check
  if (doctor?.weeklySchedule?.length) {
    const dayOfWeek = DAY_NAMES[slotDateTime.getDay()];
    const daySchedule = doctor.weeklySchedule.find(
      (item) => String(item.day).toLowerCase() === dayOfWeek.toLowerCase(),
    );
    if (daySchedule && daySchedule.enabled === false) {
      return `Doctor is not available on ${dayOfWeek}s.`;
    }
    if (daySchedule) {
      const start = parseSlotTime(daySchedule.startTime);
      const end = parseSlotTime(daySchedule.endTime);
      if (start && end) {
        const slotMinutes =
          slotDateTime.getHours() * 60 + slotDateTime.getMinutes();
        const startMinutes = start.hour * 60 + start.minute;
        const endMinutes = end.hour * 60 + end.minute;
        if (slotMinutes < startMinutes || slotMinutes >= endMinutes) {
          return `Doctor is available from ${daySchedule.startTime} to ${daySchedule.endTime} on ${dayOfWeek}s.`;
        }
      }
    }
  }

  // Doctor leave dates
  if (doctor?.leaveDates?.length && doctor.leaveDates.includes(slotDate)) {
    return "Doctor is on leave on this date. Please select another date.";
  }

  // Blocked holidays
  if (
    doctor?.blockedHolidays?.length &&
    doctor.blockedHolidays.some((holiday) => holiday.date === slotDate)
  ) {
    return "Doctor is unavailable on this date (holiday). Please select another date.";
  }

  // Per-date doctor time slots (overrides weekly schedule if present)
  const specificSlots =
    doctor?.timeSlots?.filter((item) => item.date === slotDate) || [];
  if (specificSlots.length) {
    const slotMinutes =
      slotDateTime.getHours() * 60 + slotDateTime.getMinutes();
    const isInSlot = specificSlots.some((item) => {
      if (item.isAvailable === false) return false;
      const start = parseSlotTime(item.startTime);
      const end = parseSlotTime(item.endTime);
      if (!start || !end) return false;
      const startMinutes = start.hour * 60 + start.minute;
      const endMinutes = end.hour * 60 + end.minute;
      return slotMinutes >= startMinutes && slotMinutes < endMinutes;
    });
    if (!isInSlot) {
      return "Doctor is not available at this time on the selected date.";
    }
  }

  return null;
};

// Check whether the doctor works on a given date
export const isDoctorAvailableOnDate = (doctor, slotDate) => {
  const date = parseSlotDate(slotDate);
  if (!date) return false;

  // Leave dates
  if (doctor?.leaveDates?.length && doctor.leaveDates.includes(slotDate))
    return false;

  // Blocked holidays
  if (
    doctor?.blockedHolidays?.length &&
    doctor.blockedHolidays.some((holiday) => holiday.date === slotDate)
  ) {
    return false;
  }

  // Weekly schedule
  if (doctor?.weeklySchedule?.length) {
    const dayOfWeek = DAY_NAMES[date.getDay()];
    const daySchedule = doctor.weeklySchedule.find(
      (item) => String(item.day).toLowerCase() === dayOfWeek.toLowerCase(),
    );
    if (!daySchedule || daySchedule.enabled === false) return false;
  }

  return true;
};

/**
 * Generate valid slots for a doctor on a specific date.
 * Filters by weekly schedule, leave dates, holidays, and per-date time slots.
 * When the date is today, past slots are excluded.
 */
export const generateAvailableSlots = ({
  doctor,
  slotDate,
  slotDuration = 30,
  now = new Date(),
  bookedSlots = [],
}) => {
  const date = parseSlotDate(slotDate);
  if (!date) return [];

  if (!isDoctorAvailableOnDate(doctor, slotDate)) return [];

  const dayOfWeek = DAY_NAMES[date.getDay()];
  const daySchedule = doctor?.weeklySchedule?.find(
    (item) => String(item.day).toLowerCase() === dayOfWeek.toLowerCase(),
  );

  let startTime = "09:00 AM";
  let endTime = "05:00 PM";

  if (daySchedule) {
    startTime = daySchedule.startTime || startTime;
    endTime = daySchedule.endTime || endTime;
  } else if (doctor?.availabilitySchedule) {
    const match = String(doctor.availabilitySchedule).match(
      /(\d{1,2}:\d{2}\s?[AP]M)\s*-\s*(\d{1,2}:\d{2}\s?[AP]M)/i,
    );
    if (match) {
      startTime = match[1];
      endTime = match[2];
    }
  }

  const start = parseSlotTime(startTime);
  const end = parseSlotTime(endTime);
  if (!start || !end) return [];

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const isToday = isSameDay(today, date);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let currentMinutes = start.hour * 60 + start.minute;
  const endMinutes = end.hour * 60 + end.minute;
  const slots = [];

  while (currentMinutes < endMinutes) {
    // Skip past slots when the date is today
    if (isToday && currentMinutes <= nowMinutes) {
      currentMinutes += slotDuration;
      continue;
    }

    const hour = Math.floor(currentMinutes / 60);
    const minute = currentMinutes % 60;
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    const slot = `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;

    // Skip already-booked slots
    if (!bookedSlots.includes(slot)) {
      slots.push(slot);
    }

    currentMinutes += slotDuration;
  }

  // Per-date specific time slots override the weekly schedule when configured
  const specificSlots =
    doctor?.timeSlots?.filter((item) => item.date === slotDate) || [];
  if (specificSlots.length) {
    const filtered = slots.filter((slot) => {
      const slotMatch = parseSlotTime(slot);
      if (!slotMatch) return false;
      const slotMinutes = slotMatch.hour * 60 + slotMatch.minute;
      return specificSlots.some((item) => {
        if (item.isAvailable === false) return false;
        const startTimeParsed = parseSlotTime(item.startTime);
        const endTimeParsed = parseSlotTime(item.endTime);
        if (!startTimeParsed || !endTimeParsed) return false;
        const startMinutes = startTimeParsed.hour * 60 + startTimeParsed.minute;
        const endMinutes = endTimeParsed.hour * 60 + endTimeParsed.minute;
        return slotMinutes >= startMinutes && slotMinutes < endMinutes;
      });
    });
    if (filtered.length) return filtered;
  }

  return slots;
};
