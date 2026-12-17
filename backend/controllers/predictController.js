const Student = require("../models/Student");
const Subject = require("../models/Subject");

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
}

function getPercentage(held, attended) {
    return held === 0 ? 0 : (attended / held) * 100;
}

function getStatus(percentage) {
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

function formatSubject(subject) {
    const percentage = getPercentage(subject.held, subject.attended);

    return {
        id: subject._id,
        name: subject.name,
        held: subject.held,
        attended: subject.attended,
        percentage,
        status: getStatus(percentage),
        classesToAttend: getClassesToAttend(
            subject.held,
            subject.attended
        ),
        classesToSkip: getClassesToSkip(
            subject.held,
            subject.attended
        )
    };
}

function validateSubjectInput(body) {
    const name = typeof body.name === "string"
        ? body.name.trim()
        : "";
    const held = Number(body.held);
    const attended = Number(body.attended);

    if (!name) {
        throw createError("Subject name is required");
    }

    if (!Number.isInteger(held) || held < 1) {
        throw createError("Held classes must be a positive integer");
    }

    if (
        !Number.isInteger(attended) ||
        attended < 0 ||
        attended > held
    ) {
        throw createError(
            "Attended classes must be an integer between 0 and held classes"
        );
    }

    return {
        name,
        normalizedName: name.toLowerCase(),
        held,
        attended
    };
}

const getSubjects = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const subjects = await Subject.find({
            rollNumber: req.params.rollNumber
        }).sort({ name: 1 });
        const formattedSubjects = subjects.map(formatSubject);
        const totalHeld = formattedSubjects.reduce(
            (total, subject) => total + subject.held,
            0
        );
        const totalAttended = formattedSubjects.reduce(
            (total, subject) => total + subject.attended,
            0
        );

        res.status(200).json({
            overall: {
                held: totalHeld,
                attended: totalAttended,
                percentage: getPercentage(totalHeld, totalAttended)
            },
            subjects: formattedSubjects
        });
    } catch (error) {
        next(error);
    }
};

const addSubject = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const values = validateSubjectInput(req.body);
        const subject = await Subject.create({
            rollNumber: req.params.rollNumber,
            ...values
        });

        res.status(201).json({
            message: "Subject added",
            subject: formatSubject(subject)
        });
    } catch (error) {
        next(error);
    }
};

const updateSubject = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const values = validateSubjectInput(req.body);
        const subject = await Subject.findOneAndUpdate(
            {
                _id: req.params.subjectId,
                rollNumber: req.params.rollNumber
            },
            {
                $set: values
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!subject) {
            throw createError("Subject not found", 404);
        }

        res.status(200).json({
            message: "Subject updated",
            subject: formatSubject(subject)
        });
    } catch (error) {
        next(error);
    }
};

const deleteSubject = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const subject = await Subject.findOneAndDelete({
            _id: req.params.subjectId,
            rollNumber: req.params.rollNumber
        });

        if (!subject) {
            throw createError("Subject not found", 404);
        }

        res.status(200).json({
            message: "Subject deleted"
        });
    } catch (error) {
        next(error);
    }
};

const simulateSubject = async (req, res, next) => {
    try {
        await findStudent(req.params.rollNumber);

        const skipCount = Number(req.body.skipCount);

        if (!Number.isInteger(skipCount) || skipCount < 0) {
            throw createError("Skip count must be a non-negative integer");
        }

        const subject = await Subject.findOne({
            _id: req.body.subjectId,
            rollNumber: req.params.rollNumber
        });

        if (!subject) {
            throw createError("Subject not found", 404);
        }

        const projectedHeld = subject.held + skipCount;
        const projectedPercentage = getPercentage(
            projectedHeld,
            subject.attended
        );

        res.status(200).json({
            subject: formatSubject(subject),
            skipCount,
            projected: {
                held: projectedHeld,
                attended: subject.attended,
                percentage: projectedPercentage,
                status: getStatus(projectedPercentage)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getSubjects,
    addSubject,
    updateSubject,
    deleteSubject,
    simulateSubject
};
