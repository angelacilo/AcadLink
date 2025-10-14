(function () {
  "use strict";

  // Utility: safe log in case of errors without breaking the app
  function logDebug(message, data) {
    if (typeof window !== "undefined" && window && window.console && console.debug) {
      console.debug("[faculty-fixes] " + message, data || "");
    }
  }

  // Find the first heading text on the page
  function getPrimaryHeadingText() {
    var headings = Array.from(document.querySelectorAll("h1, h2"));
    var visible = headings.find(function (el) {
      var style = window.getComputedStyle(el);
      return style && style.display !== "none" && style.visibility !== "hidden" && el.textContent.trim().length > 0;
    });
    return visible ? visible.textContent.trim() : "";
  }

  // Find a label element by its visible text (case-insensitive)
  function findLabelByText(targetText) {
    var labels = Array.from(document.querySelectorAll("label"));
    var regex = new RegExp("^" + targetText.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&") + ":?\n?\s*$", "i");
    return labels.find(function (lab) { return regex.test((lab.textContent || "").trim()); }) || null;
  }

  // Given a label element, try to find the input/select inside its typical container
  function findInputNearLabel(labelEl) {
    if (!labelEl) return null;
    var container = labelEl.closest("div");
    if (!container) container = labelEl.parentElement;
    if (!container) return null;
    return container.querySelector("input, select, textarea");
  }

  // Hide an element container safely while keeping it in the DOM (so frameworks keep state)
  function hideContainerOf(el) {
    if (!el) return;
    var container = el.closest("div");
    if (!container) container = el.parentElement;
    if (!container) return;
    if (container.dataset.ffHidden === "1") return; // already applied
    container.style.display = "none";
    container.dataset.ffHidden = "1";
  }

  // Fix 1: On Edit Faculty, hide the Student ID field
  function applyHideStudentIdIfEditing() {
    var heading = getPrimaryHeadingText();
    // Only apply on pages that look like Edit Faculty
    var isEditFaculty = /\bedit\b/i.test(heading) && /\bfaculty\b/i.test(heading);
    if (!isEditFaculty) return false;

    var label = findLabelByText("Student ID");
    if (!label) return false;

    var input = findInputNearLabel(label);
    if (!input) return false;

    hideContainerOf(input);
    logDebug("Hidden Student ID field on Edit Faculty page");
    return true;
  }

  // Fix 2: On Add New Faculty, clear 'optional' placeholder from Faculty ID field
  function applyClearOptionalPlaceholderOnAdd() {
    var heading = getPrimaryHeadingText();
    var isAddFaculty = /\badd\b/i.test(heading) && /\bfaculty\b/i.test(heading);
    if (!isAddFaculty) return false;

    var label = findLabelByText("Faculty ID");
    if (!label) return false;

    var input = findInputNearLabel(label);
    if (!input) return false;

    var current = input.getAttribute("placeholder") || "";
    if (/optional/i.test(current)) {
      input.setAttribute("placeholder", "");
      input.dataset.ffPlaceholderCleared = "1";
      logDebug("Cleared 'optional' placeholder for Faculty ID on Add Faculty page");
      return true;
    }

    return false;
  }

  function applyAllFixes() {
    var changed = false;
    try { changed = applyHideStudentIdIfEditing() || changed; } catch (_) {}
    try { changed = applyClearOptionalPlaceholderOnAdd() || changed; } catch (_) {}
    return changed;
  }

  // Run when DOM is ready and also observe future route/page changes
  function init() {
    // Initial attempt
    applyAllFixes();

    // Observe app root for SPA route renders
    var root = document.getElementById("dashboard-root") || document.body;
    if (!root) return;

    var observer = new MutationObserver(function (mutations) {
      // Debounce via microtask; apply after batch
      Promise.resolve().then(applyAllFixes);
    });

    observer.observe(root, { subtree: true, childList: true, characterData: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
