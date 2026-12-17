const mongoose = require("mongoose");

const periodAttendanceSchema = new mongoose.Schema(
    {
        periodNumber: {
            type: Number,
            required: true,
            min: 1
        },
        subject: {
            type: String,
            required: true,
            trim: true
        },
        status: {
            type: String,
            required: true,
            enum: ["Present", "Absent"]
        }
    },
    { _id: false }
);

const attendanceSchema = new mongoose.Schema(
    {
        rollNumber: {
            type: String,
            required: true,
            trim: true
        },
        date: {
            type: Date,
            required: true
        },
        dayStatus: {
            type: String,
            enum: ["Present", "Absent", "Holiday", "Medical"]
        },
        periods: {
            type: [periodAttendanceSchema],
            default: []
        }
    },
    { timestamps: true }
);

attendanceSchema.index({ rollNumber: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
