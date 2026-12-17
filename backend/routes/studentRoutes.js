
const express = require("express");

const {
    addStudent,
    getStudentByRollNumber
} = require("../controllers/studentController");

const router = express.Router();

router.post("/", addStudent);

router.get("/:rollNumber", getStudentByRollNumber);

module.exports = router;
