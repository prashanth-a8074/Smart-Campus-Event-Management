(() => {
  "use strict";

  // LocalStorage Keys
  const STORAGE_KEYS = {
    EVENTS: "scems_events_v1",
    REGISTRATIONS: "scems_registrations_v1",
    DEPT_LIMIT: "scems_dept_limit_v1",
    THEME: "scems_theme_v1"
  };

  // Initial Sample Events from Specification
  const DEFAULT_EVENTS = [
    { id: "E101", name: "Hackathon", maxSeats: 3 },
    { id: "E102", name: "AI Workshop", maxSeats: 2 },
    { id: "E103", name: "Web Development", maxSeats: 4 }
  ];

  // Initial Sample Registrations from Specification
  const DEFAULT_REGISTRATIONS = [
    {
      studentId: "101",
      name: "Rahul",
      dept: "CSE",
      email: "rahul101@campus.edu",
      eventId: "E101",
      status: "CONFIRMED",
      timestamp: 1700000001000
    },
    {
      studentId: "102",
      name: "Priya",
      dept: "ECE",
      email: "priya102@campus.edu",
      eventId: "E101",
      status: "CONFIRMED",
      timestamp: 1700000002000
    },
    {
      studentId: "103",
      name: "Arjun",
      dept: "CSM",
      email: "arjun103@campus.edu",
      eventId: "E101",
      status: "CONFIRMED",
      timestamp: 1700000003000
    },
    {
      studentId: "104",
      name: "Sneha",
      dept: "CSE",
      email: "sneha104@campus.edu",
      eventId: "E101",
      status: "WAITLIST",
      timestamp: 1700000004000
    },
    {
      studentId: "105",
      name: "Kiran",
      dept: "IT",
      email: "kiran105@campus.edu",
      eventId: "E102",
      status: "CONFIRMED",
      timestamp: 1700000005000
    }
  ];

  // Default department-wise registration limit per event (Surprise Change)
  const DEFAULT_DEPT_LIMIT = 2;

  // Application State
  let state = {
    events: [],
    registrations: [],
    deptLimit: DEFAULT_DEPT_LIMIT,
    theme: "light"
  };

  // DOM References
  const dom = {
    alertContainer: document.getElementById("alertContainer"),
    eventCardsContainer: document.getElementById("eventCardsContainer"),
    statsTableBody: document.getElementById("statsTableBody"),
    overallSummaryBadge: document.getElementById("overallSummaryBadge"),
    registrationsTableBody: document.getElementById("registrationsTableBody"),
    registrationForm: document.getElementById("registrationForm"),
    studentId: document.getElementById("studentId"),
    studentName: document.getElementById("studentName"),
    studentDept: document.getElementById("studentDept"),
    eventSelect: document.getElementById("eventSelect"),
    studentEmail: document.getElementById("studentEmail"),
    searchStudentId: document.getElementById("searchStudentId"),
    filterEvent: document.getElementById("filterEvent"),
    filterDept: document.getElementById("filterDept"),
    btnClearFilters: document.getElementById("btnClearFilters"),
    btnResetDemo: document.getElementById("btnResetDemo"),
    deptLimitInput: document.getElementById("deptLimitInput"),
    btnSaveDeptLimit: document.getElementById("btnSaveDeptLimit"),
    darkModeSwitch: document.getElementById("darkModeSwitch"),
    darkModeLabel: document.getElementById("darkModeLabel")
  };

  // --- Theme Handling ---
  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-bs-theme", state.theme);
    dom.darkModeSwitch.checked = state.theme === "dark";
    dom.darkModeLabel.innerHTML =
      state.theme === "dark"
        ? `<i class="bi bi-sun-fill text-warning"></i> Light`
        : `<i class="bi bi-moon-stars-fill text-warning"></i> Dark`;
    localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
  }

  // --- Persistence Helpers ---
  function loadState() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
    applyTheme(savedTheme);

    const savedEvents = localStorage.getItem(STORAGE_KEYS.EVENTS);
    const savedRegs = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
    const savedLimit = localStorage.getItem(STORAGE_KEYS.DEPT_LIMIT);

    if (savedEvents && savedRegs) {
      state.events = JSON.parse(savedEvents);
      state.registrations = JSON.parse(savedRegs);
      state.deptLimit = savedLimit ? parseInt(savedLimit, 10) : DEFAULT_DEPT_LIMIT;
    } else {
      resetToSampleData(false);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(state.events));
    localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(state.registrations));
    localStorage.setItem(STORAGE_KEYS.DEPT_LIMIT, String(state.deptLimit));
  }

  function resetToSampleData(notify = true) {
    state.events = structuredClone(DEFAULT_EVENTS);
    state.registrations = structuredClone(DEFAULT_REGISTRATIONS);
    state.deptLimit = DEFAULT_DEPT_LIMIT;
    saveState();
    if (notify) {
      showAlert("Sample events and student registrations have been restored.", "info");
      renderAll();
    }
  }

  // --- Alert Feedback ---
  function showAlert(message, type = "success") {
    const iconMap = {
      success: "bi-check-circle-fill",
      warning: "bi-exclamation-triangle-fill",
      danger: "bi-x-octagon-fill",
      info: "bi-info-circle-fill"
    };

    dom.alertContainer.innerHTML = `
      <div class="alert alert-${type} alert-dismissible fade show d-flex align-items-center shadow-sm mb-0" role="alert">
        <i class="bi ${iconMap[type] || iconMap.info} me-2 fs-5"></i>
        <div>${message}</div>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>
    `;
  }

  // --- Core Business Logic ---
  function getEventById(eventId) {
    return state.events.find((ev) => ev.id === eventId);
  }

  function getEventMetrics(eventId) {
    const event = getEventById(eventId);
    const eventRegs = state.registrations.filter((r) => r.eventId === eventId);
    const confirmed = eventRegs.filter((r) => r.status === "CONFIRMED");
    const waitlist = eventRegs
      .filter((r) => r.status === "WAITLIST")
      .sort((a, b) => a.timestamp - b.timestamp);

    const deptCounts = confirmed.reduce((acc, r) => {
      acc[r.dept] = (acc[r.dept] || 0) + 1;
      return acc;
    }, {});

    return {
      event,
      confirmedCount: confirmed.length,
      availableSeats: Math.max(0, event.maxSeats - confirmed.length),
      waitlistCount: waitlist.length,
      waitlistQueue: waitlist,
      deptCounts
    };
  }

  function canConfirmRegistration(eventId, dept) {
    const metrics = getEventMetrics(eventId);
    const hasEventSeat = metrics.confirmedCount < metrics.event.maxSeats;
    const currentDeptCount = metrics.deptCounts[dept] || 0;
    const withinDeptQuota = currentDeptCount < state.deptLimit;
    return {
      allowed: hasEventSeat && withinDeptQuota,
      reason: !hasEventSeat
        ? "Event has reached maximum seat capacity"
        : !withinDeptQuota
        ? `Department (${dept}) reached its limit of ${state.deptLimit} confirmed seat(s) for this event`
        : ""
    };
  }

  function validateFormInputs({ studentId, name, dept, eventId, email }) {
    const errors = [];
    const idRegex = /^[A-Za-z0-9_-]{2,20}$/;
    const nameRegex = /^[A-Za-z\s.'-]{2,50}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!idRegex.test(studentId)) {
      errors.push("Student ID must be 2–20 alphanumeric characters.");
      dom.studentId.classList.add("is-invalid");
    } else {
      dom.studentId.classList.remove("is-invalid");
    }

    if (!nameRegex.test(name)) {
      errors.push("Name must contain at least 2 valid alphabetic characters.");
      dom.studentName.classList.add("is-invalid");
    } else {
      dom.studentName.classList.remove("is-invalid");
    }

    if (!dept) {
      errors.push("Please select a valid department.");
      dom.studentDept.classList.add("is-invalid");
    } else {
      dom.studentDept.classList.remove("is-invalid");
    }

    if (!eventId || !getEventById(eventId)) {
      errors.push("Please select a valid campus event.");
      dom.eventSelect.classList.add("is-invalid");
    } else {
      dom.eventSelect.classList.remove("is-invalid");
    }

    if (!emailRegex.test(email)) {
      errors.push("Please enter a valid email address.");
      dom.studentEmail.classList.add("is-invalid");
    } else {
      dom.studentEmail.classList.remove("is-invalid");
    }

    return errors;
  }

  function handleRegisterStudent(e) {
    e.preventDefault();

    const payload = {
      studentId: dom.studentId.value.trim().toUpperCase(),
      name: dom.studentName.value.trim(),
      dept: dom.studentDept.value.trim(),
      eventId: dom.eventSelect.value.trim(),
      email: dom.studentEmail.value.trim().toLowerCase()
    };

    const validationErrors = validateFormInputs(payload);
    if (validationErrors.length > 0) {
      showAlert(`<strong>Validation Error:</strong> ${validationErrors[0]}`, "danger");
      return;
    }

    // Rule 3: Prevent duplicate registration (Student ID + Event ID)
    const isDuplicate = state.registrations.some(
      (r) => r.studentId.toUpperCase() === payload.studentId && r.eventId === payload.eventId
    );

    if (isDuplicate) {
      showAlert(
        `<strong>Duplicate Blocked:</strong> Student <strong>${payload.studentId}</strong> is already registered or waitlisted for <strong>${getEventById(payload.eventId).name}</strong>.`,
        "danger"
      );
      return;
    }

    // Rule 4, 5 & Surprise Change: Check overall capacity + department limit
    const eligibility = canConfirmRegistration(payload.eventId, payload.dept);
    const assignedStatus = eligibility.allowed ? "CONFIRMED" : "WAITLIST";

    state.registrations.push({
      ...payload,
      status: assignedStatus,
      timestamp: Date.now()
    });

    saveState();
    dom.registrationForm.reset();
    renderAll();

    const eventName = getEventById(payload.eventId).name;
    if (assignedStatus === "CONFIRMED") {
      showAlert(
        `<strong>Registration Confirmed!</strong> ${payload.name} (${payload.studentId} - ${payload.dept}) is confirmed for <strong>${eventName}</strong>.`,
        "success"
      );
    } else {
      const queuePos = getEventMetrics(payload.eventId).waitlistCount;
      showAlert(
        `<strong>Added to Waiting List (Position #${queuePos}):</strong> ${eligibility.reason}. ${payload.name} (${payload.studentId}) has been placed on the FIFO waiting list for <strong>${eventName}</strong>.`,
        "warning"
      );
    }
  }

  // Rule 9: Cancel registration & promote first eligible FIFO waiting-list student
  function handleCancelRegistration(studentId, eventId) {
    const targetIndex = state.registrations.findIndex(
      (r) => r.studentId === studentId && r.eventId === eventId
    );
    if (targetIndex === -1) return;

    const removed = state.registrations[targetIndex];
    const eventName = getEventById(eventId).name;
    state.registrations.splice(targetIndex, 1);

    let promotionNote = "";

    if (removed.status === "CONFIRMED") {
      const waitlistCandidates = state.registrations
        .filter((r) => r.eventId === eventId && r.status === "WAITLIST")
        .sort((a, b) => a.timestamp - b.timestamp);

      const nextEligible = waitlistCandidates.find(
        (candidate) => canConfirmRegistration(eventId, candidate.dept).allowed
      );

      if (nextEligible) {
        nextEligible.status = "CONFIRMED";
        promotionNote = ` <strong>FIFO Promotion:</strong> ${nextEligible.name} (${nextEligible.studentId} - ${nextEligible.dept}) was automatically promoted from the waiting list!`;
      }
    }

    saveState();
    renderAll();
    showAlert(
      `Cancelled registration for <strong>${removed.name} (${removed.studentId})</strong> in <strong>${eventName}</strong>.${promotionNote}`,
      "info"
    );
  }

  function handleUpdateDeptLimit() {
    const newLimit = parseInt(dom.deptLimitInput.value, 10);
    if (isNaN(newLimit) || newLimit < 1 || newLimit > 50) {
      showAlert("Department limit must be a valid number between 1 and 50.", "danger");
      dom.deptLimitInput.value = state.deptLimit;
      return;
    }

    state.deptLimit = newLimit;
    saveState();
    renderAll();
    showAlert(
      `<strong>Policy Updated:</strong> Maximum confirmed seats per department per event is now <strong>${newLimit}</strong>.`,
      "success"
    );
  }

  // --- Rendering Functions ---
  function renderEventDropdowns() {
    const currentFormSelection = dom.eventSelect.value;
    const currentFilterSelection = dom.filterEvent.value;

    dom.eventSelect.innerHTML = `<option value="">Choose Event...</option>` +
      state.events
        .map((ev) => {
          const m = getEventMetrics(ev.id);
          const tag = m.availableSeats > 0 ? `${m.availableSeats} seats left` : "FULL - Waitlist";
          return `<option value="${ev.id}">${ev.id} - ${ev.name} (${tag})</option>`;
        })
        .join("");

    dom.filterEvent.innerHTML = `<option value="ALL">All Events</option>` +
      state.events
        .map((ev) => `<option value="${ev.id}">${ev.id} - ${ev.name}</option>`)
        .join("");

    if (currentFormSelection) dom.eventSelect.value = currentFormSelection;
    if (currentFilterSelection) dom.filterEvent.value = currentFilterSelection;
  }

  function renderEventCards() {
    dom.eventCardsContainer.innerHTML = state.events
      .map((ev) => {
        const m = getEventMetrics(ev.id);
        const pct = Math.min(100, Math.round((m.confirmedCount / ev.maxSeats) * 100));
        const isFull = m.availableSeats === 0;

        return `
          <div class="col-12 col-md-4">
            <div class="card event-card shadow-sm border-0 h-100 ${isFull ? "event-full" : ""}">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <span class="badge bg-secondary mb-1">${ev.id}</span>
                    <h5 class="card-title fw-bold mb-0">${ev.name}</h5>
                  </div>
                  <span class="badge ${isFull ? "bg-danger" : "bg-success"}">
                    ${isFull ? "Full (Waitlist Open)" : `${m.availableSeats} Available`}
                  </span>
                </div>

                <div class="d-flex justify-content-between small text-body-secondary mt-3 mb-1">
                  <span>Confirmed: <strong>${m.confirmedCount} / ${ev.maxSeats}</strong></span>
                  <span>Waitlist: <strong>${m.waitlistCount}</strong></span>
                </div>
                <div class="progress">
                  <div class="progress-bar ${isFull ? "bg-danger" : "bg-primary"}"
                       role="progressbar"
                       style="width: ${pct}%"
                       aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderStatsTable() {
    let totalConfirmed = 0;
    let totalWaitlist = 0;

    dom.statsTableBody.innerHTML = state.events
      .map((ev) => {
        const m = getEventMetrics(ev.id);
        totalConfirmed += m.confirmedCount;
        totalWaitlist += m.waitlistCount;

        const deptBadges = Object.entries(m.deptCounts)
          .map(([dept, count]) => {
            const atLimit = count >= state.deptLimit;
            return `<span class="badge ${atLimit ? "bg-warning text-dark" : "bg-body-secondary text-body border"} me-1">${dept}: ${count}/${state.deptLimit}</span>`;
          })
          .join("") || `<span class="text-body-secondary small">None</span>`;

        return `
          <tr>
            <td class="fw-semibold">${ev.id}</td>
            <td>${ev.name}</td>
            <td class="text-center">${ev.maxSeats}</td>
            <td class="text-center fw-bold text-success">${m.confirmedCount}</td>
            <td class="text-center fw-bold ${m.availableSeats === 0 ? "text-danger" : "text-primary"}">${m.availableSeats}</td>
            <td class="text-center fw-bold text-warning-emphasis">${m.waitlistCount}</td>
            <td>${deptBadges}</td>
          </tr>
        `;
      })
      .join("");

    dom.overallSummaryBadge.textContent = `Confirmed: ${totalConfirmed} | Waitlisted: ${totalWaitlist}`;
  }

  function renderRegistrationsTable() {
    const searchQuery = dom.searchStudentId.value.trim().toUpperCase();
    const selectedEvent = dom.filterEvent.value;
    const selectedDept = dom.filterDept.value;

    const waitlistRankMap = {};
    state.events.forEach((ev) => {
      const m = getEventMetrics(ev.id);
      m.waitlistQueue.forEach((item, idx) => {
        waitlistRankMap[`${item.studentId}_${ev.id}`] = idx + 1;
      });
    });

    const filtered = state.registrations.filter((reg) => {
      const matchesId = !searchQuery || reg.studentId.toUpperCase().includes(searchQuery);
      const matchesEvent = selectedEvent === "ALL" || reg.eventId === selectedEvent;
      const matchesDept = selectedDept === "ALL" || reg.dept === selectedDept;
      return matchesId && matchesEvent && matchesDept;
    });

    if (filtered.length === 0) {
      dom.registrationsTableBody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center py-4 text-body-secondary">
            <i class="bi bi-inbox fs-4 d-block mb-1"></i>
            No matching student registrations found.
          </td>
        </tr>
      `;
      return;
    }

    dom.registrationsTableBody.innerHTML = filtered
      .map((reg, index) => {
        const eventObj = getEventById(reg.eventId);
        const rank = waitlistRankMap[`${reg.studentId}_${reg.eventId}`];
        const statusBadge =
          reg.status === "CONFIRMED"
            ? `<span class="badge badge-status-confirmed"><i class="bi bi-check2-circle me-1"></i>Confirmed</span>`
            : `<span class="badge badge-status-waitlist"><i class="bi bi-hourglass-split me-1"></i>Waitlist #${rank}</span>`;

        return `
          <tr>
            <td>${index + 1}</td>
            <td class="fw-bold">${reg.studentId}</td>
            <td>${reg.name}</td>
            <td><span class="badge bg-secondary-subtle text-body border">${reg.dept}</span></td>
            <td class="small text-body-secondary">${reg.email}</td>
            <td><strong>${reg.eventId}</strong> - ${eventObj ? eventObj.name : ""}</td>
            <td>${statusBadge}</td>
            <td class="text-end">
              <button class="btn btn-outline-danger btn-sm btn-cancel"
                      data-student-id="${reg.studentId}"
                      data-event-id="${reg.eventId}">
                <i class="bi bi-trash"></i> Cancel
              </button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAll() {
    dom.deptLimitInput.value = state.deptLimit;
    renderEventDropdowns();
    renderEventCards();
    renderStatsTable();
    renderRegistrationsTable();
  }

  // --- Event Listeners ---
  function bindEvents() {
    dom.registrationForm.addEventListener("submit", handleRegisterStudent);

    dom.registrationsTableBody.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-cancel");
      if (!btn) return;
      const { studentId, eventId } = btn.dataset;
      handleCancelRegistration(studentId, eventId);
    });

    dom.searchStudentId.addEventListener("input", renderRegistrationsTable);
    dom.filterEvent.addEventListener("change", renderRegistrationsTable);
    dom.filterDept.addEventListener("change", renderRegistrationsTable);

    dom.btnClearFilters.addEventListener("click", () => {
      dom.searchStudentId.value = "";
      dom.filterEvent.value = "ALL";
      dom.filterDept.value = "ALL";
      renderRegistrationsTable();
    });

    dom.btnSaveDeptLimit.addEventListener("click", handleUpdateDeptLimit);
    dom.btnResetDemo.addEventListener("click", () => resetToSampleData(true));

    // Dark Mode Toggle Switch
    dom.darkModeSwitch.addEventListener("change", (e) => {
      applyTheme(e.target.checked ? "dark" : "light");
    });
  }

  // --- Initialize App ---
  loadState();
  bindEvents();
  renderAll();
})();