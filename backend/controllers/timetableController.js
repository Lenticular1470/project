
const { parse } = require("csv-parse/sync");

const Student = require("../models/Student");
const Timetable = require("../models/Timetable");
const Attendance = require("../models/Attendance");
const {
    parseDate,
    getToday,
    addMonths,
    getDayName,
    formatDate
} = require("../utils/date");

const validDays = [
    "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday", "Sunday"
];

function createError(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
}

async function findStudent(rollNumber) {
    const student = await Student.findOne({
        rollNumber,
        isDeleted: false
    });

    if (!student) {
        throw createError("Student not found", 404);
    }

    return student;
}

function parseSchedule(csvBuffer) {
    const csv = csvBuffer.toString("utf8").replace(/^\uFEFF/, "");
    let records;

    try {
        records = parse(csv, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });
    } catch (error) {
        throw createError(`Invalid CSV: ${error.message}`);
    }

    if (!Array.isArray(records) || records.length === 0) {
        throw createError("CSV file is empty");
    }

    const seenDays = new Set();
    const schedule = [];

    for (const record of records) {
        const dayKey = Object.keys(record).find(
            key => key.trim().toLowerCase() === "day"
        );
        const day = dayKey ? record[dayKey]?.trim() : "";

        if (!validDays.includes(day)) {
            throw createError(`Invalid day in CSV: ${day || "missing"}`);
        }

        if (seenDays.has(day)) {
            throw createError(`Duplicate day in CSV: ${day}`);
        }

        seenDays.add(day);

        const periods = [];

        for (const key of Object.keys(record)) {
            const match = key.trim().match(/^period\s*(\d+)$/i);

            if (!match) {
                continue;
            }

            const periodNumber = Number(match[1]);
            const subject = record[key]?.trim();

            if (!subject) {
                continue;
            }

            periods.push({
                periodNumber,
                subject
            });
        }

        periods.sort((a, b) => a.periodNumber - b.periodNumber);

        if (periods.length === 0) {
            throw createError(`No periods found for ${day}`);
        }

        schedule.push({ day, periods });
    }

    return schedule;
}

function normalizeStatus(value) {
    if (typeof value !== "string") {
        return null;
    }

    const normalized = value.trim().toLowerCase();

    if (["p", "present"].includes(normalized)) {
        return "Present";
    }

    if (["a", "absent"].includes(normalized)) {
        return "Absent";
    }

    if (normalized === "holiday") {
        return "Holiday";
    }

    if (normalized === "medical") {
        return "Medical";
    }

    return null;
}

function getScheduleForDate(timetable, date) {
    const day = getDayName(date);
    return timetable.schedule.find(item => item.day === day);
}

function getStatusForPeriod(attendance, periodNumber) {
    if (!attendance) {
        return null;
    }

    if (attendance.dayStatus) {
        return attendance.dayStatus;
    }

    const period = attendance.periods.find(
        item => item.periodNumber === periodNumber
    );

    return period ? period.status : null;
}

function getSubjectStatus(percentage) {
    if (percentage >= 75) {
        return "Safe";
    }

    if (percentage >= 65) {
        return "Condonation";
    }

    return "Detained";
}

function getClassesToAttend(held, attended) {
    if (held === 0 || attended / held >= 0.75) {
        return 0;
    }

    return Math.ceil((0.75 * held - attended) / 0.25);
}

function getClassesToSkip(held, attended) {
    if (held === 0 || attended / held < 0.75) {
        return 0;
    }

    return Math.max(0, Math.floor(attended / 0.75 - held));
}

const uploadTimetable = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        if (!req.file) {
            throw createError("A CSV timetable file is required");
        }

        const months = Number(req.body.months);

        if (!Number.isInteger(months) || months < 1) {
            throw createError("Months must be a positive integer");
        }

        let startDate = req.body.startDate
            ? parseDate(req.body.startDate)
            : getToday();

        if (!startDate) {
            throw createError("Start date must use YYYY-MM-DD");
        }

        const schedule = parseSchedule(req.file.buffer);
        const endDate = addMonths(startDate, months);
        const timetable = await Timetable.findOneAndUpdate(
            { rollNumber: req.params.rollNumber },
            {
                $set: {
                    startDate,
                    endDate,
                    months,
                    schedule
                }
            },
            {
                upsert: true,
                new: true,
                runValidators: true
            }
        );

        res.status(200).json({
            message: "Timetable uploaded successfully",
            timetable
        });
    } catch (error) {
        next(error);
    }
};

const getTimetable = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const timetable = await Timetable.findOne({
            rollNumber: req.params.rollNumber
        });

        if (!timetable) {
            throw createError("Timetable not configured", 404);
        }

        res.status(200).json({
            timetable
        });
    } catch (error) {
        next(error);
    }
};

const getDayTimetable = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const date = parseDate(req.params.date);

        if (!date) {
            throw createError("Date must use YYYY-MM-DD");
        }

        const timetable = await Timetable.findOne({
            rollNumber: req.params.rollNumber
        });

        if (!timetable) {
            throw createError("Timetable not configured", 404);
        }

        if (date < timetable.startDate || date > timetable.endDate) {
            throw createError("Date is outside the timetable period", 404);
        }

        const daySchedule = getScheduleForDate(timetable, date);
        const attendance = await Attendance.findOne({
            rollNumber: req.params.rollNumber,
            date
        });

        const periods = daySchedule
            ? daySchedule.periods.map(period => ({
                ...period.toObject(),
                status: getStatusForPeriod(attendance, period.periodNumber)
            }))
            : [];

        res.status(200).json({
            date: formatDate(date),
            day: getDayName(date),
            dayStatus: attendance?.dayStatus || null,
            periods
        });
    } catch (error) {
        next(error);
    }
};

const markAttendance = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const date = parseDate(req.body.date);

        if (!date) {
            throw createError("Date must use YYYY-MM-DD");
        }

        const timetable = await Timetable.findOne({
            rollNumber: req.params.rollNumber
        });

        if (!timetable) {
            throw createError("Timetable not configured", 404);
        }

        if (date < timetable.startDate || date > timetable.endDate) {
            throw createError("Date is outside the timetable period", 404);
        }

        const daySchedule = getScheduleForDate(timetable, date);
        const hasDayStatus = req.body.dayStatus !== undefined;
        const hasPeriod = req.body.periodNumber !== undefined;

        if (hasDayStatus === hasPeriod) {
            throw createError(
                "Provide either dayStatus or periodNumber"
            );
        }

        if (hasDayStatus) {
            const dayStatus = normalizeStatus(req.body.dayStatus);

            if (!dayStatus) {
                throw createError(
                    "Day status must be Present, Absent, Holiday, or Medical"
                );
            }

            const attendance = await Attendance.findOneAndUpdate(
                {
                    rollNumber: req.params.rollNumber,
                    date
                },
                {
                    $set: {
                        dayStatus,
                        periods: []
                    }
                },
                {
                    upsert: true,
                    new: true,
                    runValidators: true
                }
            );

            return res.status(200).json({
                message: "Day attendance saved",
                attendance
            });
        }

        const periodNumber = Number(req.body.periodNumber);
        const status = normalizeStatus(req.body.status);

        if (!Number.isInteger(periodNumber) || periodNumber < 1) {
            throw createError("Period number must be a positive integer");
        }

        if (!["Present", "Absent"].includes(status)) {
            throw createError("Period status must be Present or Absent");
        }

        const period = daySchedule?.periods.find(
            item => item.periodNumber === periodNumber
        );

        if (!period) {
            throw createError("Period not found for this date", 404);
        }

        let attendance = await Attendance.findOne({
            rollNumber: req.params.rollNumber,
            date
        });

        if (!attendance) {
            attendance = new Attendance({
                rollNumber: req.params.rollNumber,
                date,
                periods: []
            });
        }

        if (attendance.dayStatus) {
            const previousDayStatus = attendance.dayStatus;
            attendance.dayStatus = undefined;

            if (
                previousDayStatus === "Present" ||
                previousDayStatus === "Absent"
            ) {
                attendance.periods = daySchedule.periods.map(item => ({
                    periodNumber: item.periodNumber,
                    subject: item.subject,
                    status: previousDayStatus
                }));
            } else {
                attendance.periods = [];
            }
        }

        const existingPeriod = attendance.periods.find(
            item => item.periodNumber === periodNumber
        );

        if (existingPeriod) {
            existingPeriod.subject = period.subject;
            existingPeriod.status = status;
        } else {
            attendance.periods.push({
                periodNumber,
                subject: period.subject,
                status
            });
        }

        await attendance.save();

        res.status(200).json({
            message: "Period attendance saved",
            attendance
        });
    } catch (error) {
        next(error);
    }
};

const getAttendance = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const timetable = await Timetable.findOne({
            rollNumber: req.params.rollNumber
        });

        if (!timetable) {
            throw createError("Timetable not configured", 404);
        }

        let query = {
            rollNumber: req.params.rollNumber
        };

        if (req.query.date) {
            const date = parseDate(req.query.date);

            if (!date) {
                throw createError("Date must use YYYY-MM-DD");
            }

            if (date < timetable.startDate || date > timetable.endDate) {
                throw createError(
                    "Date is outside the timetable period",
                    404
                );
            }

            query.date = date;
        } else {
            const from = req.query.from
                ? parseDate(req.query.from)
                : timetable.startDate;
            const to = req.query.to
                ? parseDate(req.query.to)
                : timetable.endDate;

            if (
                !from ||
                !to ||
                from > to ||
                from < timetable.startDate ||
                to > timetable.endDate
            ) {
                throw createError("From and to dates must use YYYY-MM-DD");
            }

            query.date = {
                $gte: from,
                $lte: to
            };
        }

        const attendance = await Attendance.find(query).sort({ date: 1 });

        res.status(200).json({
            attendance
        });
    } catch (error) {
        next(error);
    }
};

const getAttendanceMatrix = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const timetable = await Timetable.findOne({
            rollNumber: req.params.rollNumber
        });

        if (!timetable) {
            throw createError("Timetable not configured", 404);
        }

        const from = req.query.from
            ? parseDate(req.query.from)
            : timetable.startDate;
        const to = req.query.to
            ? parseDate(req.query.to)
            : timetable.endDate;

        if (
            !from ||
            !to ||
            from > to ||
            from < timetable.startDate ||
            to > timetable.endDate
        ) {
            throw createError("Invalid date range");
        }

        const attendanceRecords = await Attendance.find({
            rollNumber: req.params.rollNumber,
            date: {
                $gte: from,
                $lte: to
            }
        });
        const attendanceByDate = new Map(
            attendanceRecords.map(record => [
                formatDate(record.date),
                record
            ])
        );
        const dates = [];
        const periodNumbers = new Set();

        for (
            let date = new Date(from);
            date <= to;
            date.setUTCDate(date.getUTCDate() + 1)
        ) {
            const daySchedule = getScheduleForDate(timetable, date);
            const dateString = formatDate(date);

            for (const period of daySchedule?.periods || []) {
                periodNumbers.add(period.periodNumber);
            }

            dates.push({
                date: dateString,
                day: getDayName(date),
                attendance: attendanceByDate.get(dateString) || null
            });
        }

        const rows = [...periodNumbers]
            .sort((a, b) => a - b)
            .map(periodNumber => ({
                periodNumber,
                cells: dates.map(dateItem => {
                    const daySchedule = getScheduleForDate(
                        timetable,
                        parseDate(dateItem.date)
                    );
                    const period = daySchedule?.periods.find(
                        item => item.periodNumber === periodNumber
                    );

                    return {
                        date: dateItem.date,
                        subject: period?.subject || null,
                        status: period
                            ? getStatusForPeriod(
                                dateItem.attendance,
                                periodNumber
                            )
                            : null
                    };
                })
            }));

        res.status(200).json({
            dates: dates.map(item => ({
                date: item.date,
                day: item.day
            })),
            rows
        });
    } catch (error) {
        next(error);
    }
};

const getAttendanceSummary = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const timetable = await Timetable.findOne({
            rollNumber: req.params.rollNumber
        });

        if (!timetable) {
            throw createError("Timetable not configured", 404);
        }

        const attendanceRecords = await Attendance.find({
            rollNumber: req.params.rollNumber,
            date: {
                $gte: timetable.startDate,
                $lte: timetable.endDate
            }
        });
        const subjects = new Map();

        function addSubject(subject, attended) {
            if (!subjects.has(subject)) {
                subjects.set(subject, {
                    name: subject,
                    held: 0,
                    attended: 0
                });
            }

            const summary = subjects.get(subject);
            summary.held += 1;

            if (attended) {
                summary.attended += 1;
            }
        }

        for (const attendance of attendanceRecords) {
            const daySchedule = getScheduleForDate(
                timetable,
                attendance.date
            );

            if (!daySchedule) {
                continue;
            }

            if (attendance.dayStatus) {
                if (
                    attendance.dayStatus === "Holiday" ||
                    attendance.dayStatus === "Medical"
                ) {
                    continue;
                }

                for (const period of daySchedule.periods) {
                    addSubject(
                        period.subject,
                        attendance.dayStatus === "Present"
                    );
                }

                continue;
            }

            for (const period of attendance.periods) {
                const scheduledPeriod = daySchedule.periods.find(
                    item => item.periodNumber === period.periodNumber
                );

                if (scheduledPeriod) {
                    addSubject(
                        scheduledPeriod.subject,
                        period.status === "Present"
                    );
                }
            }
        }

        const subjectSummary = [...subjects.values()].map(subject => {
            const percentage = subject.held === 0
                ? 0
                : (subject.attended / subject.held) * 100;

            return {
                ...subject,
                percentage,
                status: getSubjectStatus(percentage),
                classesToAttend: getClassesToAttend(
                    subject.held,
                    subject.attended
                ),
                classesToSkip: getClassesToSkip(
                    subject.held,
                    subject.attended
                )
            };
        });
        const totalHeld = subjectSummary.reduce(
            (total, subject) => total + subject.held,
            0
        );
        const totalAttended = subjectSummary.reduce(
            (total, subject) => total + subject.attended,
            0
        );

        res.status(200).json({
            overall: {
                held: totalHeld,
                attended: totalAttended,
                percentage: totalHeld === 0
                    ? 0
                    : (totalAttended / totalHeld) * 100
            },
            subjects: subjectSummary
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadTimetable,
    getTimetable,
    getDayTimetable,
    markAttendance,
    getAttendance,
    getAttendanceMatrix,
    getAttendanceSummary
};
