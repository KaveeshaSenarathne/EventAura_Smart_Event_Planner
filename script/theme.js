/* ==========================================================
   THEME SWITCHER (Light / Dark mode)
========================================================== */

(function () {
    "use strict";

    const THEME_KEY = "eventaura.theme";
    const root = document.documentElement;

    function readSavedTheme() {
        try {
            const saved = localStorage.getItem(THEME_KEY);
            // Only accept the two known values (storage can be edited by users)
            return saved === "dark" || saved === "light" ? saved : null;
        } catch (error) {
            return null;
        }
    }

    function systemTheme() {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    }

    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);

        const button = document.getElementById("themeToggle");

        if (button) {
            const next = theme === "dark" ? "light" : "dark";
            const icon = document.getElementById("themeIcon");

            // Sun icon in dark mode (click for light), moon icon in light mode
            if (icon) {
                icon.src = theme === "dark" ? "images/icons/sun.svg" : "images/icons/moon.svg";
            }
            button.setAttribute("aria-label", "Switch to " + next + " mode");
            button.setAttribute("title", "Switch to " + next + " mode");
        }
    }

    applyTheme(readSavedTheme() || systemTheme());

    document.addEventListener("DOMContentLoaded", function () {
        applyTheme(root.getAttribute("data-theme"));

        const button = document.getElementById("themeToggle");

        if (!button) {
            return;
        }

        button.addEventListener("click", function () {
            const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";

            applyTheme(next);

            try {
                localStorage.setItem(THEME_KEY, next);
            } catch (error) {

            }
        });
    });
}());
