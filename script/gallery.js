/* ==========================================================
   EVENT PORTFOLIO IMAGE SLIDER
   Arrows, dots, keyboard, swipe and optional auto-play.
========================================================== */

(function () {
    "use strict";

    const gallery = document.getElementById("gallery");

    if (!gallery) {
        return;
    }

    const DELAY = 4500;
    const track = gallery.querySelector(".gallery-track");
    const slides = Array.from(gallery.querySelectorAll(".gallery-slide"));
    const dotsContainer = gallery.querySelector(".gallery-dots");
    const playButton = document.getElementById("galleryPlay");
    const viewport = gallery.querySelector(".gallery-viewport");

    let current = 0;
    let timer = null;
    let hovering = false;
    let focused = false;
    // Respect users who prefer less movement
    let playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dots = slides.map(function (slide, index) {
        const dot = document.createElement("button");

        dot.type = "button";
        dot.className = "gallery-dot";
        dot.setAttribute("aria-label", "Show photo " + (index + 1) + " of " + slides.length);
        dot.addEventListener("click", function () {
            show(index);
        });
        dotsContainer.appendChild(dot);

        return dot;
    });

    function show(index) {
        // The remainder makes the slider loop at both ends
        current = (index + slides.length) % slides.length;
        track.style.transform = "translateX(-" + current * 100 + "%)";

        slides.forEach(function (slide, i) {
            slide.setAttribute("aria-hidden", String(i !== current));
        });

        dots.forEach(function (dot, i) {
            dot.classList.toggle("active", i === current);
            dot.setAttribute("aria-current", String(i === current));
        });

        restartTimer();
    }

    function restartTimer() {
        window.clearInterval(timer);

        if (playing && !hovering && !focused) {
            timer = window.setInterval(function () {
                show(current + 1);
            }, DELAY);
        }
    }

    function updatePlayButton() {
        playButton.textContent = playing ? "Pause Slideshow" : "Play Slideshow";
    }

    document.getElementById("galleryPrev").addEventListener("click", function () {
        show(current - 1);
    });

    document.getElementById("galleryNext").addEventListener("click", function () {
        show(current + 1);
    });

    playButton.addEventListener("click", function () {
        playing = !playing;
        updatePlayButton();
        restartTimer();
    });

    // Pause while the visitor is looking at or using the photos
    viewport.addEventListener("mouseenter", function () {
        hovering = true;
        restartTimer();
    });

    viewport.addEventListener("mouseleave", function () {
        hovering = false;
        restartTimer();
    });

    viewport.addEventListener("focusin", function () {
        focused = true;
        restartTimer();
    });

    viewport.addEventListener("focusout", function () {
        focused = false;
        restartTimer();
    });

    gallery.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") {
            show(current - 1);
        } else if (event.key === "ArrowRight") {
            show(current + 1);
        }
    });

    // Swipe on touch screens
    let touchStart = null;

    viewport.addEventListener("touchstart", function (event) {
        touchStart = event.changedTouches[0].clientX;
    }, { passive: true });

    viewport.addEventListener("touchend", function (event) {
        if (touchStart === null) {
            return;
        }

        const distance = event.changedTouches[0].clientX - touchStart;

        if (Math.abs(distance) > 40) {
            show(current + (distance < 0 ? 1 : -1));
        }

        touchStart = null;
    }, { passive: true });

    gallery.classList.add("is-ready");
    updatePlayButton();
    show(0);
}());
