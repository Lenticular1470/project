const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const rollNumber = document.getElementById("rollNumber")
            .value.trim();

        if (rollNumber === "") {
            alert("Please enter your roll number");
            return;
        }

        sessionStorage.setItem("studentRoll", rollNumber);

        window.location.href = "home.html";

    });

}



const studentRoll = document.getElementById("studentRoll");

if (studentRoll) {

    studentRoll.textContent =
        sessionStorage.getItem("studentRoll") || "Not entered";

}



function openWeekly() {

    window.location.href = "weekly.html";

}

function openMonthly() {

    window.location.href = "monthly.html";

}
function logoutStudent() {

    sessionStorage.removeItem("studentRoll");

}