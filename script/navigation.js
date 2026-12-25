/* ----- Testimonials Navigation ------*/

const aboutLink = document.getElementById("about-link");
const testimonialsLink = document.getElementById("testimonials-link");
const reviewsSection = document.getElementById("reviews");

if (aboutLink && testimonialsLink && reviewsSection) {

    testimonialsLink.addEventListener("click", function () {
        testimonialsLink.classList.add("active");
        aboutLink.classList.remove("active");
    });

    const observer = new IntersectionObserver((entries) => {

        entries.forEach((entry) => {

            if (entry.isIntersecting) {
                testimonialsLink.classList.add("active");
                aboutLink.classList.remove("active");
            } else if (window.scrollY < reviewsSection.offsetTop) {
                aboutLink.classList.add("active");
                testimonialsLink.classList.remove("active");
            }

        });

    }, {
        rootMargin: "-100px 0px -65% 0px",
        threshold: 0
    });

    observer.observe(reviewsSection);
}

/* ------ Review Carousel Navigation ------ */

const reviewSlider = document.getElementById("review-slider");
const prevButton = document.getElementById("prev-review");
const nextButton = document.getElementById("next-review");

if (reviewSlider && prevButton && nextButton) {

    function cardStep() {
        const card = reviewSlider.querySelector(".review-card");
        const gap = parseFloat(getComputedStyle(reviewSlider).columnGap) || 0;

        return card ? card.offsetWidth + gap : reviewSlider.clientWidth;
    }

    function maxScroll() {
        return reviewSlider.scrollWidth - reviewSlider.clientWidth;
    }

    nextButton.addEventListener("click", function () {

        const atEnd = reviewSlider.scrollLeft >= maxScroll() - 5;

        reviewSlider.scrollTo({
            left: atEnd ? 0 : reviewSlider.scrollLeft + cardStep(),
            behavior: "smooth"
        });

    });

    prevButton.addEventListener("click", function () {

        const atStart = reviewSlider.scrollLeft <= 5;

        reviewSlider.scrollTo({
            left: atStart ? maxScroll() : reviewSlider.scrollLeft - cardStep(),
            behavior: "smooth"
        });

    });

}
