/* =============================================================================
   Contact form, newsletter and customer reviews hadlings are included here.  
================================================================================ */

(function (app) {
    "use strict";

    function byId(id) {
        return document.getElementById(id);
    }

    /* ----- Contact form ----- */

    const contactForm = byId("contactForm");

    if (contactForm) {
        const subjects = Array.from(byId("subject").options)
            .map(function (option) { return option.value; })
            .filter(Boolean);

        const validator = app.validateForm(contactForm, {
            name: app.rules.name,
            email: app.rules.email,
            phone: app.rules.phone,
            subject: app.rules.oneOf(subjects, "subject"),
            message: app.rules.message
        });

        contactForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const output = byId("formMessage");

            if (!validator.validate()) {
                app.showMessage(output, "Please correct the highlighted fields.", true);
                return;
            }

            const entry = { sentAt: new Date().toISOString() };

            ["name", "email", "phone", "subject", "message"].forEach(function (id) {
                entry[id] = byId(id).value.trim();
            });

            const messages = app.getList(app.keys.messages).slice(-19);
            messages.push(entry);

            if (!app.storage.set(app.keys.messages, messages)) {
                app.showMessage(output, "Your browser blocked saving.", true);
                return;
            }

            contactForm.reset();
            app.showMessage(output, "Thank you, " + entry.name +
                ". Your message has been saved on this device.");
        });
    }

    /* ----- Newsletter ----- */

    const newsletter = document.querySelector(".newsletter-form");

    if (newsletter) {
        const validator = app.validateForm(newsletter, {
            newsletterEmail: app.rules.email
        });

        newsletter.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!validator.validate()) {
                app.showMessage(byId("newsletterMessage"), "");
                return;
            }

            const saved = app.storage.set(app.keys.subscriber,
                byId("newsletterEmail").value.trim());

            newsletter.reset();
            app.showMessage(byId("newsletterMessage"),
                saved ? "Thank you for subscribing." : "Your browser blocked saving.", !saved);
        });
    }

    /* ----- Customer reviews ----- */

    const reviewForm = document.querySelector(".review-form");
    const slider = byId("review-slider");

    if (reviewForm && slider) {
        const types = Array.from(byId("event-type").options)
            .map(function (option) { return option.value; })
            .filter(Boolean);
        const ratings = ["1", "2", "3", "4", "5"];

        const rules = {
            "review-name": app.rules.name,
            "event-type": app.rules.oneOf(types, "event type"),
            "rating": app.rules.oneOf(ratings, "rating"),
            "review-message": app.rules.message
        };

        const validator = app.validateForm(reviewForm, rules);

        const isValidReview = function (review) {
            return Boolean(review) &&
                ["name", "type", "rating", "text"].every(function (key) {
                    return typeof review[key] === "string";
                }) &&
                !rules["review-name"](review.name) &&
                !rules["event-type"](review.type) &&
                !rules.rating(review.rating) &&
                !rules["review-message"](review.text);
        };

        const photoInput = byId("review-photo");
        const photoPreview = byId("reviewPhotoPreview");
        let photoData = "";

        const clearPhoto = function () {
            photoData = "";
            photoPreview.hidden = true;
            photoPreview.removeAttribute("src");
        };

        photoInput.addEventListener("change", function () {
            const file = photoInput.files[0];

            clearPhoto();
            app.setError(photoInput, "");

            if (!file) {
                return;
            }

            const problem = app.checkImageFile(file);

            if (problem) {
                photoInput.value = "";
                app.setError(photoInput, problem);
                return;
            }

            app.resizeImage(file, 120, function (dataUrl) {
                if (!dataUrl) {
                    photoInput.value = "";
                    app.setError(photoInput, "That file could not be read as an image.");
                    return;
                }

                photoData = dataUrl;
                photoPreview.src = dataUrl;
                photoPreview.hidden = false;
            });
        });

        const addReviewCard = function (review) {
            const card = app.createElement("article", "review-card");
            const stars = app.createElement("div", "review-stars",
                "★".repeat(Number(review.rating)));
            const info = app.createElement("div", "reviewer-info");
            const details = app.createElement("div");
            let avatar;

            // Saved data can be edited, so only our own JPEG format is shown
            if (app.isSafeImage(review.photo)) {
                avatar = document.createElement("img");
                avatar.src = review.photo;
                avatar.alt = review.name;
            } else {
                avatar = app.createElement("span", "reviewer-initial",
                    Array.from(review.name)[0].toUpperCase());
                avatar.setAttribute("aria-hidden", "true");
            }

            stars.setAttribute("role", "img");
            stars.setAttribute("aria-label", review.rating + " out of 5 stars");

            details.append(
                app.createElement("h3", "", review.name),
                app.createElement("span", "", review.type)
            );
            info.append(avatar, details);
            card.append(stars, app.createElement("p", "review-text", "\"" + review.text + "\""), info);
            slider.appendChild(card);

            return card;
        };

        app.getList(app.keys.reviews).filter(isValidReview).forEach(addReviewCard);

        reviewForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const output = byId("reviewMessage");

            if (!validator.validate()) {
                app.showMessage(output, "Please correct the highlighted fields.", true);
                return;
            }

            const review = {
                name: byId("review-name").value.trim(),
                type: byId("event-type").value,
                rating: byId("rating").value,
                text: byId("review-message").value.trim(),
                photo: photoData
            };

            const reviews = app.getList(app.keys.reviews).filter(isValidReview).slice(-19);
            reviews.push(review);

            if (!app.storage.set(app.keys.reviews, reviews)) {
                app.showMessage(output, "Your browser blocked saving.", true);
                return;
            }

            const card = addReviewCard(review);

            reviewForm.reset();
            clearPhoto();
            app.showMessage(output, "Thank you. Your review has been added to the slider above.");
            slider.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
        });
    }

}(window.EventAura));