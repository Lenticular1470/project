const express = require("express");
const multer = require("multer");

const {
    uploadTimetable,
    getTimetable,
    getDayTimetable,
    markAttendance,
    getAttendance,
    getAttendanceMatrix,
    getAttendanceSummary
} = require("../controllers/timetableController");

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!file.originalname.toLowerCase().endsWith(".csv")) {
            const error = new Error("Only CSV files are allowed");
            error.status = 400;
            return callback(error);
        }

        callback(null, true);
    }
});

router.post("/:rollNumber/upload", upload.single("timetable"), uploadTimetable);
router.get("/:rollNumber/config", getTimetable);
router.get("/:rollNumber/date/:date", getDayTimetable);
router.post("/:rollNumber/attendance", markAttendance);
router.get("/:rollNumber/attendance", getAttendance);
router.get("/:rollNumber/attendance/matrix", getAttendanceMatrix);
router.get("/:rollNumber/attendance/summary", getAttendanceSummary);

module.exports = router;