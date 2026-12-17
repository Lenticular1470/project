
// LOGIN PAGE

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        // Get the entered roll number
        const rollNumber = document.getElementById("rollNumber")
            .value.trim();

        // Check whether the input is empty
        if (rollNumber === "") {
            alert("Please enter your roll number");
            return;
        }

        // Store roll number for this browser session
        sessionStorage.setItem("studentRoll", rollNumber);

        // Move to dashboard
        window.location.href = "home.html";

    });

}


// DASHBOARD PAGE

const studentRoll = document.getElementById("studentRoll");

if (studentRoll) {

    // Display the entered roll number
    studentRoll.textContent =
        sessionStorage.getItem("studentRoll") || "Not entered";

}


// NAVIGATION FUNCTIONS

function openWeekly() {

    window.location.href = "weekly.html";

}

function openMonthly() {

    // Open the existing Phase 1 attendance dashboard
    window.location.href = "monthly.html";

}
function logoutStudent() {

    // Clear the student's session
    sessionStorage.removeItem("studentRoll");

}