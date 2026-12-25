/* ==========================================================
   PROFILE PAGE (User Dashboard)
========================================================== */

(function (app) {
    "use strict";

    const form = document.getElementById("profileForm");

    if (!form) {
        return;
    }

    function byId(id) {
        return document.getElementById(id);
    }

    const FIELDS = ["fullName", "email", "phone", "location"];
    const message = byId("profileMessage");

    const validator = app.validateForm(form, {
        fullName: app.rules.name,
        email: app.rules.email,
        phone: app.rules.phone,
        location: app.rules.optionalLocation
    });

    function showSidebar(profile) {
        byId("sidebarName").textContent = profile.fullName || "Customer Name";
        byId("sidebarEmail").textContent = profile.email || "customer@email.com";
    }

    function loadProfile() {
        const saved = app.storage.get(app.keys.profile);
        const profile = {};

        if (saved && typeof saved === "object") {
            FIELDS.forEach(function (key) {
                profile[key] = typeof saved[key] === "string" ? saved[key] : "";
                byId(key).value = profile[key];
            });
        }

        showSidebar(profile);
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!validator.validate()) {
            app.showMessage(message, "Please correct the highlighted fields.", true);
            return;
        }

        const profile = {};

        FIELDS.forEach(function (key) {
            profile[key] = byId(key).value.trim();
        });

        if (app.storage.set(app.keys.profile, profile)) {
            showSidebar(profile);
            app.showMessage(message, "Your details have been saved on this device.");
        } else {
            app.showMessage(message, "Your browser blocked saving.", true);
        }
    });

    /* ----- Dashboard summary ----- */

    function renderStats(bookings) {
        const today = app.dateString(0);
        const upcoming = bookings.filter(function (booking) {
            return booking.eventDate >= today;
        });
        const value = upcoming.reduce(function (sum, booking) {
            return sum + app.calculateEstimate(
                booking.packageName, booking.guests, booking.services).total;
        }, 0);
        const next = upcoming.map(function (booking) {
            return booking.eventDate;
        }).sort()[0];

        byId("statBookings").textContent = String(bookings.length);
        byId("statUpcoming").textContent = String(upcoming.length);
        byId("statValue").textContent = app.formatMoney(value);
        byId("statNext").textContent = next || "None yet";
    }

    /* ----- My bookings ----- */

    function createBookingCard(booking) {
        const card = app.createElement("article", "booking-item");
        const estimate = app.calculateEstimate(
            booking.packageName, booking.guests, booking.services);
        const extras = booking.services.map(function (id) {
            return app.findService(id).name;
        }).concat(booking.customServices);

        card.appendChild(app.createElement("h3", "",
            booking.eventType + " - " + booking.packageName));

        [
            ["Reference", booking.id],
            ["Booked by", booking.fullName],
            ["Contact", booking.email + " | " + booking.phone],
            ["Date and time", booking.eventDate + " at " + booking.eventTime],
            ["Location", booking.location],
            ["Guests", String(booking.guests)],
            ["Additional services", extras.join(", ") || "None"],
            ["Budget", booking.budget || "Not given"],
            ["Requirements", booking.requirements || "None"],
            ["Estimated total", app.formatMoney(estimate.total)]
        ].forEach(function (detail) {
            const line = app.createElement("p");

            line.append(
                app.createElement("strong", "", detail[0] + ": "),
                document.createTextNode(detail[1])
            );
            card.appendChild(line);
        });

        card.appendChild(app.createElement("span", "booking-status",
            booking.eventDate >= app.dateString(0) ? "Pending confirmation" : "Event date passed"));

        const remove = app.createElement("button", "booking-remove", "Remove Booking");
        remove.type = "button";
        remove.addEventListener("click", function () {
            if (window.confirm("Remove booking " + booking.id + " from this device?")) {
                const remaining = app.loadBookings().bookings.filter(function (item) {
                    return item.id !== booking.id;
                });

                app.storage.set(app.keys.bookings, remaining);
                renderBookings();
            }
        });
        card.appendChild(remove);

        return card;
    }

    function renderBookings() {
        const result = app.loadBookings();
        const list = byId("bookingList");

        list.replaceChildren();

        if (result.rejected > 0) {
            list.appendChild(app.createElement("p", "integrity-warning",
                result.rejected + " saved record(s) were ignored because they failed " +
                "the data integrity check."));
        }

        if (!result.bookings.length) {
            const empty = app.createElement("p", "no-bookings", "You have no bookings yet. ");
            const link = app.createElement("a", "", "Book an event");

            link.href = "booking.html";
            empty.appendChild(link);
            list.appendChild(empty);
        }

        result.bookings.slice().reverse().forEach(function (booking) {
            list.appendChild(createBookingCard(booking));
        });

        renderStats(result.bookings);
    }

    /* ----- Profile photo ----- */

    const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB before resizing
    const AVATAR_SIZE = 240;
    const AVATAR_PREFIX = "data:image/jpeg;base64,";
    const DEFAULT_AVATAR = "images/icons/user.png";
    const avatarMessage = byId("avatarMessage");

    function showAvatar(dataUrl) {

        const valid = typeof dataUrl === "string" &&
            dataUrl.startsWith(AVATAR_PREFIX) &&
            /^[A-Za-z0-9+/=]+$/.test(dataUrl.slice(AVATAR_PREFIX.length));

        byId("avatarImage").src = valid ? dataUrl : DEFAULT_AVATAR;
        byId("avatarFrame").classList.toggle("has-photo", valid);
        byId("avatarRemove").hidden = !valid;
    }

    function resizeImage(file, done) {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = function () {

            const side = Math.min(image.width, image.height);
            const canvas = document.createElement("canvas");

            canvas.width = AVATAR_SIZE;
            canvas.height = AVATAR_SIZE;
            canvas.getContext("2d").drawImage(
                image,
                (image.width - side) / 2, (image.height - side) / 2, side, side,
                0, 0, AVATAR_SIZE, AVATAR_SIZE);

            URL.revokeObjectURL(url);
            done(canvas.toDataURL("image/jpeg", 0.85));
        };

        image.onerror = function () {
            URL.revokeObjectURL(url);
            done(null);
        };

        image.src = url;
    }

    byId("avatarUpload").addEventListener("click", function () {
        byId("avatarInput").click();
    });

    byId("avatarInput").addEventListener("change", function (event) {
        const file = event.target.files[0];

        event.target.value = ""; // lets the same file be chosen again

        if (!file) {
            return;
        }

        if (!AVATAR_TYPES.includes(file.type)) {
            app.showMessage(avatarMessage, "Please choose a JPG, PNG or WebP image.", true);
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            app.showMessage(avatarMessage, "The image is too large. Choose one under 5 MB.", true);
            return;
        }

        resizeImage(file, function (dataUrl) {
            if (!dataUrl) {
                app.showMessage(avatarMessage, "That file could not be read as an image.", true);
            } else if (!app.storage.set(app.keys.avatar, dataUrl)) {
                app.showMessage(avatarMessage, "Your browser blocked saving the photo.", true);
            } else {
                showAvatar(dataUrl);
                app.showMessage(avatarMessage, "Your profile photo has been updated.");
            }
        });
    });

    byId("avatarRemove").addEventListener("click", function () {
        app.storage.remove(app.keys.avatar);
        showAvatar(null);
        app.showMessage(avatarMessage, "Your profile photo has been removed.");
    });

    showAvatar(app.storage.get(app.keys.avatar));

    /* ----- Menu and log out ----- */

    const menuLinks = document.querySelectorAll(".profile-menu a");

    menuLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            menuLinks.forEach(function (other) {
                other.classList.toggle("active", other === link);
            });
        });
    });

    byId("logoutBtn").addEventListener("click", function () {
        const confirmed = window.confirm(
            "Logging out will remove your profile and bookings from this device. Continue?");

        if (!confirmed) {
            return;
        }

        [app.keys.profile, app.keys.bookings, app.keys.draft,
            app.keys.selectedPackage, app.keys.messages, app.keys.subscriber,
            app.keys.avatar]
            .forEach(app.storage.remove);

        form.reset();
        validator.clear();
        showSidebar({});
        showAvatar(null);
        renderBookings();
        app.showMessage(message, "You have been logged out and your data was removed.");
    });

    loadProfile();
    renderBookings();

}(window.EventAura));
