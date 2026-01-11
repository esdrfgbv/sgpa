// 🔥 Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyAtEud4956o9UVtYI7h9dAXdQyo0aQtM8o",
    authDomain: "sgpa-1bb97.firebaseapp.com",
    databaseURL: "https://sgpa-1bb97-default-rtdb.firebaseio.com",
    projectId: "sgpa-1bb97",
    storageBucket: "sgpa-1bb97.firebasestorage.app",
    messagingSenderId: "719869241484",
    appId: "1:719869241484:web:e37116a5c0d383460333a9"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

/* ---------------- OPTIONS ---------------- */

const gradeOptions = `
<option value="">--Select--</option>
<option value="I">I</option>
<option value="10">O</option>
<option value="9">A+</option>
<option value="8">A</option>
<option value="7">B+</option>
<option value="6">B</option>
<option value="5">C</option>
`;

const typeOptions = `
<option value="">--Select--</option>
<option value="T">T</option>
<option value="TP">TP</option>
<option value="P">P</option>
`;

/* ---------------- HELPERS ---------------- */

function convertGP(raw) {
    if (raw > 9 && raw <= 10) return { grade: "O", gp: 10 };
    if (raw > 8 && raw <= 9) return { grade: "A+", gp: 9 };
    if (raw > 7 && raw <= 8) return { grade: "A", gp: 8 };
    if (raw > 6 && raw <= 7) return { grade: "B+", gp: 7 };
    if (raw > 5 && raw <= 6) return { grade: "B", gp: 6 };
    return { grade: "C", gp: 5 };
}

function labMarksToGP(marks) {
    if (marks >= 90) return 10;
    if (marks >= 80) return 9;
    if (marks >= 70) return 8;
    if (marks >= 60) return 7;
    if (marks >= 50) return 6;
    return 5;
}

function toggleLabInput(select) {
    const row = select.closest("tr");
    const lab = row.querySelector(".lab");

    if (select.value === "TP" || select.value === "P") {
        lab.style.display = "";
        lab.disabled = false;
    } else {
        lab.style.display = "none";
        lab.value = "";
        lab.disabled = true;
    }

    calcSubject(select);
}

/* ---------------- TABLE ---------------- */

function generateTable() {
    let n = numSubjects.value;
    let clad = hasClad.value;

    if (!n || !clad) {
        alert("Please fill all details");
        return;
    }

    tableBody.innerHTML = "";

    for (let i = 1; i <= n; i++) {
        tableBody.innerHTML += `
        <tr>
            <td>Subject ${i}</td>

            <td>
                <select class="type" onchange="toggleLabInput(this)">
                    ${typeOptions}
                </select>
            </td>

            <td><select class="s1" onchange="calcSubject(this)">${gradeOptions}</select></td>
            <td><select class="s2" onchange="calcSubject(this)">${gradeOptions}</select></td>
            <td><select class="le" onchange="calcSubject(this)">${gradeOptions}</select></td>

            <td>
                <input type="number" class="lab"
                       min="0" max="100"
                       placeholder="0–100"
                       style="display:none" disabled
                       onchange="calcSubject(this)">
            </td>

            <td>
                <select class="credit">
                    <option value="">--</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                </select>
            </td>

            <td class="overall" data-gp="">--</td>
        </tr>`;
    }

    subjectTable.classList.remove("hidden");
    calcBtn.classList.remove("hidden");
    cladDiv.classList.toggle("hidden", clad === "no");
}

/* ---------------- PER SUBJECT ---------------- */

function calcSubject(el) {
    const row = el.closest("tr");

    const type = row.querySelector(".type").value;
    const s1 = row.querySelector(".s1").value;
    const s2 = row.querySelector(".s2").value;
    const le = row.querySelector(".le").value;
    const labVal = row.querySelector(".lab").value;
    const cell = row.querySelector(".overall");

    if (!type || !s1 || !s2 || !le) {
        cell.innerHTML = "--";
        cell.dataset.gp = "";
        return;
    }

    if (s1 === "I" && s2 === "I") {
        cell.innerHTML = "<span style='color:red;font-weight:bold'>Invalid</span>";
        cell.dataset.gp = "";
        return;
    }

    let theoryRaw = 0;
    if (s1 !== "I") theoryRaw += parseInt(s1) * 0.30;
    if (s2 !== "I") theoryRaw += parseInt(s2) * 0.45;
    if (le !== "I") theoryRaw += parseInt(le) * 0.25;

    const theoryGP = convertGP(theoryRaw).gp;
    let finalGP = theoryGP;

    if (type === "TP") {
        if (labVal === "") return;
        const labGP = labMarksToGP(parseInt(labVal));
        finalGP = theoryGP * 0.70 + labGP * 0.30;
    }

    if (type === "P") {
        if (labVal === "") return;
        finalGP = labMarksToGP(parseInt(labVal));
    }

    const conv = convertGP(finalGP);
    cell.dataset.gp = conv.gp;
    cell.innerHTML = conv.grade;
}

/* ---------------- SGPA + FULL DB SAVE ---------------- */

function calculateSGPA() {
    let rows = document.querySelectorAll("#tableBody tr");

    let totalCredits = 0;
    let cumulativeGP = 0;
    let subjectsData = [];

    rows.forEach((row, index) => {
        const type = row.querySelector(".type").value;
        const s1 = row.querySelector(".s1").value;
        const s2 = row.querySelector(".s2").value;
        const le = row.querySelector(".le").value;
        const lab = row.querySelector(".lab").value || null;
        const credit = parseInt(row.querySelector(".credit").value);
        const finalGP = parseInt(row.querySelector(".overall").dataset.gp);
        const finalGrade = row.querySelector(".overall").innerText;

        if (!credit || !finalGP) {
            alert("Complete all subject details");
            return;
        }

        totalCredits += credit;
        cumulativeGP += finalGP * credit;

        subjectsData.push({
            subjectNumber: index + 1,
            type,
            s1,
            s2,
            le,
            labMarks: lab,
            credit,
            finalGrade,
            finalGP
        });
    });

    let cladGrade = null;

    if (hasClad.value === "yes") {
        cladGrade = oneCredit.value;
        if (!cladGrade) {
            alert("Select CLAD grade");
            return;
        }
        totalCredits += 1;
        cumulativeGP += parseInt(cladGrade);
    }

    const sgpaValue = cumulativeGP / totalCredits;

    document.getElementById("totalCredits").innerHTML =
        `Total Credits = <b>${totalCredits}</b>`;

    document.getElementById("cgp").innerHTML =
        `Cumulative Grade Points = <b>${cumulativeGP}</b>`;

    document.getElementById("sgpa").innerHTML =
        `SGPA = <b>${sgpaValue.toFixed(2)}</b>`;

    // 🔥 FULL SAVE
    db.ref("sgpa_records").push({
        timestamp: new Date().toISOString(),
        hasClad: hasClad.value,
        cladGrade,
        totalCredits,
        cumulativeGP,
        sgpa: sgpaValue.toFixed(2),
        subjects: subjectsData
    });
}
