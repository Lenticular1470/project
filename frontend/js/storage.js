
const STORAGE_KEY = "attendanceTrackerSubjects";
function loadSubjects() {
    try {
        let savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData === null) return [];

        let subjects = JSON.parse(savedData);

        if (!Array.isArray(subjects)) return [];

        return subjects;
    } catch (error) {
        return [];
    }
}

function saveSubjects(subjects) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
}
