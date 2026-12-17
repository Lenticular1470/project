const express = require("express");

const {
    getSubjects,
    addSubject,
    updateSubject,
    deleteSubject,
    simulateSubject
} = require("../controllers/predictController");

const router = express.Router();

router.get("/:rollNumber/subjects", getSubjects);
router.post("/:rollNumber/subjects", addSubject);
router.put("/:rollNumber/subjects/:subjectId", updateSubject);
router.delete("/:rollNumber/subjects/:subjectId", deleteSubject);
router.post("/:rollNumber/simulate", simulateSubject);

module.exports = router;
