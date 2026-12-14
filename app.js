
/* =================================
   DIGITSPAN - MEMORY TRAINING
================================= */

// APPLICATION SETTINGS

let settings = {
    difficulty: "adaptive",
    startingLength: 3,
    minimumLength: 2,
    maximumLength: 12,
    digitSpeed: 800,
    recallDelay: 5
};

// LOAD SAVED SETTINGS

const savedSettings = JSON.parse(
    localStorage.getItem("digitspan-settings")
);

if (savedSettings) {
    settings = { ...settings, ...savedSettings };
}

// APPLICATION STATE

let selectedMode = "forward";
let sequenceLength = settings.startingLength;
let currentSequence = "";
let correctAnswer = "";

let exercises = 0;
let correctAnswers = 0;

let history = JSON.parse(
    localStorage.getItem("digitspan-history") || "[]"
);

let lostFocusHistory = JSON.parse(
    localStorage.getItem("digitspan-lost-focus") || "[]"
);

let exerciseActive = false;
let timerId = null;

// ELEMENT REFERENCES

const display = document.getElementById("digit-display");
const instruction = document.getElementById("instruction");
const status = document.getElementById("status");
const answerInput = document.getElementById("answer");
const lostFocusButton = document.getElementById("lost-focus-btn");
const lostFocusCount = document.getElementById("lost-focus-count");

const startButton = document.getElementById("start-btn");
const submitButton = document.getElementById("submit-answer");
const nextExerciseButton = document.getElementById("next-exercise-btn");
const feedback = document.getElementById("feedback");


// =================================
// NAVIGATION
// =================================

document.querySelectorAll(".nav-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".nav-btn")
            .forEach(btn => btn.classList.remove("active"));

        document.querySelectorAll(".page")
            .forEach(page => page.classList.remove("active"));

        button.classList.add("active");

        document.getElementById(
            button.dataset.page
        ).classList.add("active");

        updateProgress();

    });

});


// =================================
// EXERCISE SELECTION
// =================================

document.querySelectorAll(".exercise-btn").forEach(button => {

    button.addEventListener("click", () => {

        // Cancel any ongoing exercise
        clearTimeout(timerId);
        exerciseActive = false;

        // Change selected training mode
        document.querySelectorAll(".exercise-btn")
            .forEach(btn => btn.classList.remove("selected"));

        button.classList.add("selected");

        selectedMode = button.dataset.mode;

        // Reset sequence length
        sequenceLength = settings.startingLength;

        // Reset display and feedback
        display.textContent = "Ready?";
        display.style.opacity = "1";

        instruction.textContent = "Selected: " + selectedMode;
        status.textContent = "Ready to start";

        feedback.textContent = "";
        answerInput.value = "";
        answerInput.disabled = false;
        answerInput.classList.add("hidden");

        // Reset buttons
        submitButton.disabled = false;
        submitButton.classList.add("hidden");

        startButton.classList.remove("hidden");
        nextExerciseButton.classList.add("hidden");


    });

});

//Use arrow keys to change the game mode
document.addEventListener("keydown", (event) => {
    // Respond to all four arrow keys
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

    if (!keys.includes(event.key)) return;

    // Don't interfere with answer entry
    if (document.activeElement === answerInput) return;

    // Only navigate on the training page
    if (!document.getElementById("training").classList.contains("active")) return;

    event.preventDefault();

    const buttons = Array.from(
        document.querySelectorAll(".exercise-btn")
    );

    const currentIndex = buttons.findIndex(
        button => button.dataset.mode === selectedMode
    );

    // Left/Up = previous; Right/Down = next
    const direction =
        (event.key === "ArrowLeft" || event.key === "ArrowUp") ? -1 : 1;

    const nextIndex =
        (currentIndex + direction + buttons.length) % buttons.length;

    buttons[nextIndex].click();
});

// =================================
// GENERATE RANDOM DIGITS
// =================================

function generateSequence(length) {

    let sequence = "";

    for (let i = 0; i < length; i++) {

        sequence += Math.floor(Math.random() * 10);

    }

    return sequence;

}


// =================================
// PREPARE ANSWER
// =================================

function prepareAnswer(sequence) {

    switch (selectedMode) {

        case "forward":

            return sequence;

        case "backward":

            return sequence.split("").reverse().join("");

        case "ascending":

            return sequence.split("").sort().join("");

        case "delayed":

            return sequence;

        default:

            return sequence;

    }

}


// =================================
// START EXERCISE
// =================================

function startExercise() {

    if (exerciseActive) return;

    exerciseActive = true;

    nextExerciseButton.classList.add("hidden");
    startButton.classList.add("hidden");
    submitButton.classList.add("hidden");
    lostFocusButton.classList.remove("hidden");
    answerInput.classList.add("hidden");

    feedback.textContent = "";

    answerInput.value = "";

    currentSequence = generateSequence(sequenceLength);

    correctAnswer = prepareAnswer(currentSequence);

    instruction.textContent = "Memorise the sequence";

    displaySequence();

}


// =================================
// DISPLAY DIGITS
// =================================

function displaySequence() {

    let index = 0;

    const gapDuration = 250; // Pause between digits (ms)

    display.style.opacity = "1";

    function showNextDigit() {

        if (index < currentSequence.length) {

            // Display the current digit
            display.textContent = currentSequence[index];

            status.textContent =
                `Digit ${index + 1} of ${sequenceLength}`;

            index++;

            // Keep digit visible for the configured duration
            timerId = setTimeout(() => {

                // Clear the display
                display.textContent = "";

                // Wait before showing the next digit
                timerId = setTimeout(() => {

                    showNextDigit();

                }, gapDuration);

            }, settings.digitSpeed);

        } else {

            // Sequence has finished
            display.textContent = "● ● ●";

            status.textContent = "Sequence hidden";

            if (selectedMode === "delayed") {
                startDistraction();
            } else {
                startRecallCountdown(settings.recallDelay);
            }
        }
    }

    showNextDigit();
}


// =================================
// RECALL COUNTDOWN
// =================================

function startRecallCountdown(seconds) {

    let remaining = seconds;

    // Lock the answer input
    answerInput.value = "";
    answerInput.disabled = true;
    answerInput.classList.add("hidden");

    submitButton.disabled = true;
    submitButton.classList.add("hidden");

    // Reset display opacity
    display.style.opacity = "1";

    function countdown() {

        if (remaining > 0) {

            // Display the remaining dots
            display.textContent =
                Array(remaining).fill("●").join(" ");

            display.style.opacity = "1";

            status.textContent = "Get ready to recall...";

            // Fade out the dots after 750ms
            timerId = setTimeout(() => {

                display.style.opacity = "0";

                // Show the next number of dots after the fade
                timerId = setTimeout(() => {

                    remaining--;
                    countdown();

                }, 250);

            }, 750);

        } else {

            // Restore opacity and begin recall
            display.style.opacity = "1";

            requestAnswer();
        }
    }

    if (remaining === 0) {
        requestAnswer();
    } else {
        countdown();
    }
}

// =================================
// DELAYED RECALL DISTRACTION
// =================================


function startDistraction() {

    // Randomly choose addition or subtraction
    const isAddition = Math.random() < 0.5;

    instruction.textContent = isAddition
        ? "Distraction: complete this addition"
        : "Distraction: complete this subtraction";

    // Generate a random starting number between 40 and 79
    const number = Math.floor(Math.random() * 40) + 40;

    // Generate a random operand between 1 and 9
    const operand = Math.floor(Math.random() * 9) + 1;

    // Calculate the correct answer
    const correctMathAnswer = isAddition
        ? number + operand
        : number - operand;

    // Display the arithmetic problem
    const operator = isAddition ? "+" : "−";

    display.textContent = `${number} ${operator} ${operand}`;

    // Prepare answer input
    answerInput.value = "";
    answerInput.classList.remove("hidden");
    answerInput.placeholder = "Enter your answer";
    answerInput.focus();

    submitButton.classList.remove("hidden");

    

    // Check the submitted answer
    submitButton.onclick = () => {

        if (Number(answerInput.value) === correctMathAnswer) {

            clearTimeout(timerId);

            answerInput.value = "";
            answerInput.classList.add("hidden");
            submitButton.classList.add("hidden");

            // Move on to digit recall
            requestAnswer();

        } else {

            feedback.textContent = "Try again.";

        }

    };

}


// =================================
// REQUEST MEMORY RECALL
// =================================

function requestAnswer() {

    instruction.textContent =
        selectedMode === "backward"
        ? "Enter the digits in reverse order"
        : selectedMode === "ascending"
        ? "Enter the digits from smallest to largest"
        : "Enter the original sequence";

    display.style.opacity = "1";
    
    display.textContent = Array(sequenceLength).fill("?").join(" ");

    answerInput.value = "";
    answerInput.disabled = false;
    answerInput.classList.remove("hidden");

    answerInput.placeholder = "Enter your sequence";

    submitButton.disabled = false;
    submitButton.classList.remove("hidden");

    submitButton.onclick = checkAnswer;

    answerInput.focus();

}


// =================================
// CHECK ANSWER
// =================================

function checkAnswer() {

    const userAnswer = answerInput.value.trim();

    if (!/^\d+$/.test(userAnswer)) {

        feedback.textContent = "Please enter digits only.";

        return;

    }

    const isCorrect = userAnswer === correctAnswer;

    exercises++;

    if (isCorrect) {

        correctAnswers++;

        feedback.textContent = "Correct! Excellent recall.";

    } else {

        feedback.innerHTML = `
        <div class="answer-comparison">
            <p>Your answer</p>
            <strong class="user-answer">${userAnswer}</strong>

            <p>Correct answer</p>
            <strong class="correct-answer">${correctAnswer}</strong>
        </div>
`;

    }

    history.push({
        date: new Date().toISOString(),
        mode: selectedMode,
        length: sequenceLength,
        correct: isCorrect
    });

    localStorage.setItem(
        "digitspan-history",
        JSON.stringify(history)
    );

    finishExercise(isCorrect);

}


// =================================
// ADJUST DIFFICULTY
// =================================

function adjustDifficulty(isCorrect) {

    if (settings.difficulty !== "adaptive") return;

    if (isCorrect) {

        sequenceLength++;

    } else {

        sequenceLength--;

    }

    sequenceLength = Math.max(
        settings.minimumLength,
        Math.min(settings.maximumLength, sequenceLength)
    );

}


// =================================
// FINISH EXERCISE
// =================================

function finishExercise(isCorrect) {

    clearTimeout(timerId);

    adjustDifficulty(isCorrect);

    exerciseActive = false;

    lostFocusButton.classList.add("hidden");
    
    display.textContent = isCorrect ? "✓" : "✕";

    instruction.textContent = "Exercise complete";

    answerInput.classList.add("hidden");
    submitButton.classList.add("hidden");

    startButton.classList.add("hidden");
    nextExerciseButton.classList.remove("hidden")
    
    // Automatically focus the next exercise button
    nextExerciseButton.focus();

    status.textContent =
        `Next sequence length: ${sequenceLength}`;

    localStorage.setItem(
        "digitspan-settings",
        JSON.stringify(settings)
    );

    updateProgress();

}

// =================================
// RECORD LOST FOCUS
// =================================

function recordLostFocus() {

    if (!exerciseActive) return;

    // Record the concentration lapse
    lostFocusHistory.push({
        date: new Date().toISOString(),
        mode: selectedMode,
        length: sequenceLength
    });

    // Save lapse history
    localStorage.setItem(
        "digitspan-lost-focus",
        JSON.stringify(lostFocusHistory)
    );

    // Update progress statistic
    lostFocusCount.textContent = lostFocusHistory.length;

    // Stop any ongoing timers
    clearTimeout(timerId);

    // End the current exercise
    exerciseActive = false;

    // Update display
    display.textContent = "—";
    instruction.textContent = "Concentration lapse recorded";
    status.textContent = "Exercise abandoned";

    // Hide input and buttons
    answerInput.classList.add("hidden");
    submitButton.classList.add("hidden");
    lostFocusButton.classList.add("hidden");

    // Allow the next exercise
    nextExerciseButton.classList.remove("hidden");

}


// =================================
// PROGRESS TRACKING
// =================================

function updateProgress() {

    const total = history.length + lostFocusHistory.length;

    const correct = history.filter(
        item => item.correct
    ).length;

    const accuracy = total
        ? Math.round(correct / total * 100)
        : 0;

    const bestSpanValue = Math.max(
        ...history.filter(x => x.correct).map(x => x.length),
        0
    );

    lostFocusCount.textContent = lostFocusHistory.length;

    document.getElementById("best-span").textContent = bestSpanValue;

    document.getElementById("accuracy").textContent =
        accuracy + "%";

    document.getElementById("total-exercises").textContent =
        total;

    const historyElement = document.getElementById("history");

    historyElement.innerHTML = "";

    const recentResults = [

        ...history.map(item => ({
            ...item,
            type: "exercise"
        })),

        ...lostFocusHistory.map(item => ({
            ...item,
            type: "lost-focus"
        }))

    ];

    recentResults
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10)
        .forEach(item => {

            const row = document.createElement("div");

            row.className = "history-item";

            const date = new Date(item.date).toLocaleDateString();

            if (item.type === "lost-focus") {

                row.textContent =
                    `${date} · ${item.mode} · ${item.length} digits · Lost focus`;

            } else {

                row.textContent =
                    `${date} · ${item.mode} · ${item.length} digits · ${item.correct ? "Correct" : "Incorrect"}`;

            }

            historyElement.appendChild(row);

        });

}


// =================================
// SETTINGS
// =================================

document.getElementById("save-settings")
    .addEventListener("click", () => {

        const speed = Number(
            document.getElementById("digit-speed").value
        );

        const delay = Number(
            document.getElementById("recall-delay").value
        );

        const length = Number(
            document.getElementById("starting-length").value
        );

        if (
            !Number.isInteger(speed) || speed < 100 || speed > 5000 ||
            !Number.isInteger(delay) || delay < 0 || delay > 60 ||
            !Number.isInteger(length) || length < 2 || length > 18
        ) {
            alert("Please enter valid settings.");
            return;
        }

        settings.difficulty =
            document.getElementById("difficulty").value;

        settings.digitSpeed = speed;
        settings.recallDelay = delay;
        settings.startingLength = length;

        sequenceLength = length;

        localStorage.setItem(
            "digitspan-settings",
            JSON.stringify(settings)
        );

        alert("Settings saved.");

    });


// =================================
// INITIALISE APPLICATION
// =================================

startButton.addEventListener("click", startExercise); 

startButton.addEventListener("keydown", (event) => {


    if (event.key === "Enter") {   
        event.preventDefault();
        startExercise();
    }

});  

lostFocusButton.addEventListener("click", recordLostFocus);

nextExerciseButton.addEventListener("click", startExercise);

nextExerciseButton.addEventListener("keydown", (event) => {


    if (event.key === "Enter") {  
        event.preventDefault();
        startExercise();
    }

});    

// Allow Enter key to submit an answer
answerInput.addEventListener("keydown", (event) => {

    if (event.key !== "Enter") return;

    event.preventDefault();

    // Submit answer if an exercise is active
    if (exerciseActive) {

        if (!submitButton.disabled &&
            !submitButton.classList.contains("hidden")) {
            submitButton.click();
        }

    } else {

        // Start next exercise if currently ready
        if (!startButton.classList.contains("hidden")) {
            startExercise();
        }

    }

});

updateProgress();
