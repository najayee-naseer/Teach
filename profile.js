var profileData = {
  step1: {
    "Name":       null,
    "Username":   null,
    "Local Area": null
  },
  step2: {
    "SDG Interest":      null,
    "Preferred Content": null,
    "Weekly Study Time": null
  },
  step3: {
    "Education Goal":  null,
    "Action Pledge":   null,
    "Community Role":  null
  }
};


var stepAttempted = { step1: false, step2: false, step3: false };

/* Total prompts across all steps (3 steps × 3 = 9).
   Used to calculate completion percentage. */
var totalPrompts = 9;


var promptMessages = {
  step1: {
    "Name":       "Step 1 of 3 — Basic Details\n\nWhat is your name?\n(Press Cancel or leave blank to skip)",
    "Username":   "Step 1 of 3 — Basic Details\n\nChoose a username:",
    "Local Area": "Step 1 of 3 — Basic Details\n\nWhere are you based? (e.g. Colombo, London):"
  },
  step2: {
    "SDG Interest":      "Step 2 of 3 — Education Interests\n\nWhich SDG topic interests you most?\n(e.g. climate, health, education, poverty):",
    "Preferred Content": "Step 2 of 3 — Education Interests\n\nWhat content format do you prefer?\n(e.g. videos, articles, podcasts, interactive):",
    "Weekly Study Time": "Step 2 of 3 — Education Interests\n\nHow much time per week can you dedicate?\n(e.g. 2 hours, 30 mins):"
  },
  step3: {
    "Education Goal":  "Step 3 of 3 — Actions & Commitments\n\nWhat is your education-related goal this year?",
    "Action Pledge":   "Step 3 of 3 — Actions & Commitments\n\nName one action you will take to support quality education:",
    "Community Role":  "Step 3 of 3 — Actions & Commitments\n\nHow would you describe your role?\n(e.g. student, mentor, volunteer, educator):"
  }
};


/* ==============================================================
   3. CORE FUNCTIONS
   Spec §4.8.8: "Use of functions to organise the logic
   (e.g. handling steps, updating progress, rendering output)."
   ============================================================== */

/**
 * escapeHtml(str)
 * Prevents XSS by converting special characters to HTML entities.
 * Creates a temporary text node to safely escape user input
 * before inserting it into the DOM via innerHTML.
 *
 * @param {string} str — raw user input from prompt()
 * @returns {string} — HTML-safe string
 */
function escapeHtml(str) {
  var div = document.createElement("div");
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}


/**
 * runStep(stepKey)
 * Runs all three prompts for a given step.
 * - Shows a prompt() dialog for each field
 * - Stores non-empty answers; leaves null for skipped
 * - Marks the step as attempted
 * - Calls renderStep() and updateProgress()
 *
 * Spec §4.8.2: "User information must be collected using
 * JavaScript prompts (prompt()), not HTML forms."
 * Spec §4.8.6: "Users must be able to skip individual prompts
 * or entire steps."
 *
 * @param {string} stepKey — "step1", "step2", or "step3"
 */
function runStep(stepKey) {
  var fields = promptMessages[stepKey];

  /* Iterate through each field in this step */
  for (var label in fields) {
    /* Show the prompt dialog */
    var answer = prompt(fields[label]);

    /* Only store non-null, non-empty answers.
       If the user presses Cancel → answer is null.
       If the user leaves it blank → answer is "".
       Both are treated as "skipped" (spec §4.8.6). */
    if (answer !== null && answer.trim() !== "") {
      profileData[stepKey][label] = answer.trim();
    }
    /* Existing non-null values are kept so revisiting
       doesn't erase previous answers. */
  }

  /* Mark this step as attempted */
  stepAttempted[stepKey] = true;

  /* Update the visible profile output */
  renderStep(stepKey);

  /* Recalculate the progress indicator */
  updateProgress();
}


/**
 * renderStep(stepKey)
 * Updates the HTML table for one step with current profileData.
 * Only shows fields that have non-null values.
 * Reveals the output section if it has any content.
 *
 * Spec §4.8.4: "JavaScript must dynamically update the displayed
 * profile content and reveal additional profile sections."
 * Spec §4.8.8: "Use of DOM manipulation to update page content."
 *
 * @param {string} stepKey — "step1", "step2", or "step3"
 */
function renderStep(stepKey) {
  var tableEl  = document.getElementById("table-" + stepKey);
  var outputEl = document.getElementById("output-" + stepKey);
  var data     = profileData[stepKey];
  var html     = "";
  var hasContent = false;

  /* Build table rows for answered fields only */
  for (var label in data) {
    if (data[label] !== null) {
      html += "<tr><td>" + label + "</td><td>" + escapeHtml(data[label]) + "</td></tr>";
      hasContent = true;
    }
  }

  /* Update the DOM */
  if (hasContent) {
    tableEl.innerHTML = html;
    outputEl.classList.add("visible"); /* Reveal section */
  } else {
    tableEl.innerHTML = "";
    outputEl.classList.remove("visible"); /* Keep hidden if all skipped */
  }
}


/**
 * countCompleted()
 * Returns total number of non-null answers across ALL steps.
 * Used to calculate the completion percentage.
 *
 * @returns {number} — count of answered prompts (0–9)
 */
function countCompleted() {
  var count = 0;
  for (var step in profileData) {
    for (var field in profileData[step]) {
      if (profileData[step][field] !== null) {
        count++;
      }
    }
  }
  return count;
}


/**
 * countStepCompleted(stepKey)
 * Returns how many fields in a single step have non-null values.
 * Used to style the step tabs (complete / partial / pending).
 *
 * @param {string} stepKey — "step1", "step2", or "step3"
 * @returns {number} — 0, 1, 2, or 3
 */
function countStepCompleted(stepKey) {
  var count = 0;
  for (var field in profileData[stepKey]) {
    if (profileData[stepKey][field] !== null) {
      count++;
    }
  }
  return count;
}


/**
 * updateProgress()
 * Recalculates and renders all progress indicators:
 * - Progress bar width + text
 * - Text counter ("Completion: X%")
 * - Step tabs (completed / partial / pending)
 * - Revisit button visibility
 * - Status message
 * - Confirmation banner (at 100%)
 *
 * Spec §4.8.5: "The page must include a profile completion
 * indicator that updates dynamically using JavaScript."
 * Spec §4.8.6: "Skipped information must be reflected in
 * the progress indicator (i.e. reduced completion level)."
 */
function updateProgress() {
  var completed = countCompleted();
  var pct = Math.round((completed / totalPrompts) * 100);

  /* --- Progress bar --- */
  var bar = document.getElementById("progressBar");
  bar.style.width = pct + "%";
  bar.textContent = pct + "%";
  bar.setAttribute("aria-valuenow", pct);

  /* --- Text counter --- */
  document.getElementById("stepCounter").textContent =
    "Completion: " + pct + "% (" + completed + "/" + totalPrompts + " prompts completed)";

  /* --- Step tabs ---
     Spec §4.8.8: "Use of conditional logic to manage
     step progression, skipped or completed prompts." */
  var steps = ["step1", "step2", "step3"];
  for (var i = 0; i < steps.length; i++) {
    var tab = document.getElementById("tab-" + steps[i]);
    var stepCount = countStepCompleted(steps[i]);

    if (stepAttempted[steps[i]]) {
      if (stepCount === 3) {
        tab.className = "step-tab completed"; /* All 3 filled */
      } else {
        tab.className = "step-tab partial";   /* Some skipped */
      }
    } else {
      tab.className = "step-tab";             /* Not attempted */
    }
  }

  /* --- Revisit buttons ---
     Spec §4.8.7: "Users must be given the option to return
     to previously skipped steps." */
  if (stepAttempted.step1) document.getElementById("revisit1").style.display = "inline-block";
  if (stepAttempted.step2) document.getElementById("revisit2").style.display = "inline-block";
  if (stepAttempted.step3) document.getElementById("revisit3").style.display = "inline-block";

  /* --- Status message + confirmation --- */
  var statusEl = document.getElementById("statusMsg");
  if (pct === 100) {
    statusEl.className = "status-msg success";
    statusEl.textContent = "Profile complete! You may revisit any step to update your answers.";
    document.getElementById("confirmation").style.display = "block";
  } else if (pct > 0) {
    statusEl.className = "status-msg info";
    statusEl.textContent = "Saved. Completion is now " + pct + "%. You may continue or revisit any step.";
    document.getElementById("confirmation").style.display = "none";
  } else {
    statusEl.className = "status-msg info";
    statusEl.textContent = "Click \"Start / Continue Profile\" to begin building your profile.";
    document.getElementById("confirmation").style.display = "none";
  }
}


/**
 * findNextStep()
 * Returns the key of the first step not yet attempted, or null.
 * Spec §4.8.3: "The progression should follow a clear order."
 *
 * @returns {string|null} — "step1", "step2", "step3", or null
 */
function findNextStep() {
  if (!stepAttempted.step1) return "step1";
  if (!stepAttempted.step2) return "step2";
  if (!stepAttempted.step3) return "step3";
  return null;
}


/**
 * resetProfile()
 * Clears all data and resets the UI to its initial state.
 */
function resetProfile() {
  /* Clear all data back to null */
  for (var step in profileData) {
    for (var field in profileData[step]) {
      profileData[step][field] = null;
    }
  }

  /* Reset tracking */
  stepAttempted = { step1: false, step2: false, step3: false };

  /* Clear DOM */
  var steps = ["step1", "step2", "step3"];
  for (var i = 0; i < steps.length; i++) {
    document.getElementById("table-" + steps[i]).innerHTML = "";
    document.getElementById("output-" + steps[i]).classList.remove("visible");
    document.getElementById("tab-" + steps[i]).className = "step-tab";
  }

  /* Hide UI elements */
  document.getElementById("confirmation").style.display = "none";
  document.getElementById("revisit1").style.display = "none";
  document.getElementById("revisit2").style.display = "none";
  document.getElementById("revisit3").style.display = "none";

  /* Reset progress bar */
  var bar = document.getElementById("progressBar");
  bar.style.width = "0%";
  bar.textContent = "0%";
  bar.setAttribute("aria-valuenow", "0");

  /* Reset text */
  document.getElementById("stepCounter").textContent =
    "Completion: 0% (0/9 prompts completed)";
  var statusEl = document.getElementById("statusMsg");
  statusEl.className = "status-msg info";
  statusEl.textContent = "Profile has been reset. Click \"Start / Continue Profile\" to begin again.";
}


/* ==============================================================
   4. EVENT LISTENERS
   Attach click handlers once the DOM is ready.
   ============================================================== */

/* Start / Continue — runs the next un-attempted step */
document.getElementById("btnStart").addEventListener("click", function () {
  var next = findNextStep();

  if (next !== null) {
    runStep(next);

    /* Offer to continue to the next step */
    var afterNext = findNextStep();
    if (afterNext !== null) {
      if (confirm("Step complete! Continue to the next step?")) {
        runStep(afterNext);
        var finalStep = findNextStep();
        if (finalStep !== null) {
          if (confirm("Step complete! Continue to the final step?")) {
            runStep(finalStep);
          }
        }
      }
    }
  } else {
    alert("All steps have been attempted.\nUse the Revisit buttons to update your answers.");
  }
});

/* Reset — clears all data after confirmation */
document.getElementById("btnReset").addEventListener("click", function () {
  if (confirm("Are you sure you want to reset your profile?\nAll data will be cleared.")) {
    resetProfile();
  }
});

/* Revisit buttons — re-run a previously attempted step
   Spec §4.8.7: "When users complete previously skipped prompts,
   the profile output must update dynamically and the progress
   indicator must adjust accordingly." */
document.getElementById("revisit1").addEventListener("click", function () { runStep("step1"); });
document.getElementById("revisit2").addEventListener("click", function () { runStep("step2"); });
document.getElementById("revisit3").addEventListener("click", function () { runStep("step3"); });
