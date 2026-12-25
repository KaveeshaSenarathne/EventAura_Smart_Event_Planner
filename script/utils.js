/* =====================================================================
   SHARED HELPERS: Local Storage, safe DOM building, form validation
   and integrity checks for saved data.
============================================================================== */

(function (app) {
    "use strict";

    /* ----- Local Storage ----- */

    app.keys = Object.freeze({
        bookings: "eventaura.bookings",
        draft: "eventaura.bookingDraft",
        selectedPackage: "eventaura.selectedPackage",
        profile: "eventaura.profile",
        messages: "eventaura.messages",
        subscriber: "eventaura.subscriber",
        reviews: "eventaura.reviews",
        avatar: "eventaura.avatar"
    });

    app.storage = Object.freeze({
        get: function (key) {
            try {
                return JSON.parse(localStorage.getItem(key));
            } catch (error) {
                return null;
            }
        },

        set: function (key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (error) {
                return false;
            }
        },

        remove: function (key) {
            try {
                localStorage.removeItem(key);
            } catch (error) {

            }
        }
    });

    app.getList = function (key) {
        const value = app.storage.get(key);
        return Array.isArray(value) ? value : [];
    };

    /* ----- Safe DOM building (XSS prevention) ----- */

    app.createElement = function (tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    };

    app.showMessage = function (element, text, isError) {
        element.textContent = text;
        element.classList.toggle("is-error", Boolean(isError));
        element.classList.toggle("is-success", Boolean(text) && !isError);
    };

    app.dateString = function (daysFromToday) {
        const date = new Date();
        date.setDate(date.getDate() + daysFromToday);

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    };

    /* ----- Validation rules ----- */

    const UNSAFE_CHARACTERS = /[<>]/;

    function isRealDate(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const parts = value.split("-").map(Number);
        const date = new Date(parts[0], parts[1] - 1, parts[2]);

        return date.getMonth() === parts[1] - 1 && date.getDate() === parts[2];
    }

    function textRule(label, min, max) {
        return function (value) {
            const text = value.trim();

            if (min > 0 && !text) {
                return label + " is required.";
            }

            if (UNSAFE_CHARACTERS.test(text)) {
                return label + " cannot contain the characters < or >.";
            }

            if (text.length < min || text.length > max) {
                return label + " must be " + min + " to " + max + " characters.";
            }

            return "";
        };
    }

    app.rules = Object.freeze({
        name: function (value) {
            const text = value.trim();

            if (!text) {
                return "Name is required.";
            }

            // Letters from any language, spaces, dots, apostrophes and hyphens
            if (!/^\p{L}[\p{L}\p{M}‍ .'’-]{1,59}$/u.test(text)) {
                return "Enter a valid name (2 to 60 letters).";
            }

            return "";
        },

        email: function (value) {
            const text = value.trim();

            if (!text) {
                return "Email address is required.";
            }

            if (text.length > 254 ||
                !/^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/.test(text)) {
                return "Enter a valid email address, such as name@example.com.";
            }

            return "";
        },

        phone: function (value) {
            const text = value.replace(/[\s-]/g, "");

            if (!text) {
                return "Phone number is required.";
            }

            if (!/^(?:\+94|0)\d{9}$/.test(text)) {
                return "Enter a Sri Lankan number, such as 076 123 4567 or +94 76 123 4567.";
            }

            return "";
        },

        eventDate: function (value) {
            if (!value) {
                return "Event date is required.";
            }

            if (!isRealDate(value)) {
                return "Enter a valid date.";
            }

            if (value < app.dateString(1)) {
                return "The event date must be tomorrow or later.";
            }

            if (value > app.dateString(730)) {
                return "The event date must be within the next two years.";
            }

            return "";
        },

        eventTime: function (value) {
            return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? "" : "Event time is required.";
        },

        guests: function (value) {
            const limits = app.catalogue.limits;
            const number = Number(value);

            if (!/^\d+$/.test(String(value).trim()) ||
                number < limits.minGuests || number > limits.maxGuests) {
                return "Enter a whole number of guests from " +
                    limits.minGuests + " to " + limits.maxGuests + ".";
            }

            return "";
        },

        location: textRule("Location", 2, 100),
        optionalLocation: textRule("Location", 0, 100),
        requirements: textRule("This field", 0, 500),
        message: textRule("Message", 10, 500),
        serviceName: textRule("Service name", 3, 50),

        // The value must be one of the allowed options
        oneOf: function (allowed, label) {
            return function (value) {
                return allowed.includes(value) ? "" : "Please select a valid " + label + ".";
            };
        }
    });

    /* ----- Showing errors on a form ----- */

    app.setError = function (field, message) {
        const errorId = field.id + "-error";
        let error = document.getElementById(errorId);

        if (!error) {
            error = app.createElement("span", "field-error");
            error.id = errorId;
            (field.closest(".form-group, .terms-section, .field-wrap") || field.parentElement)
                .appendChild(error);
        }

        error.textContent = message;

        if (message) {
            field.setAttribute("aria-invalid", "true");
            field.setAttribute("aria-describedby", errorId);
        } else {
            field.removeAttribute("aria-invalid");
            field.removeAttribute("aria-describedby");
        }
    };

    app.validateForm = function (form, rules) {
        // JavaScript messages replace the default browser pop-ups
        form.noValidate = true;

        function check(id) {
            const field = document.getElementById(id);
            const value = field.type === "checkbox" ? String(field.checked) : field.value;
            const message = rules[id](value);

            app.setError(field, message);
            return !message;
        }

        Object.keys(rules).forEach(function (id) {
            const field = document.getElementById(id);

            field.addEventListener("blur", function () {
                // Do not complain about fields the user only tabbed past
                if (field.value) {
                    check(id);
                }
            });

            ["input", "change"].forEach(function (eventName) {
                field.addEventListener(eventName, function () {
                    if (field.hasAttribute("aria-invalid")) {
                        check(id);
                    }
                });
            });
        });

        return {
            validate: function () {
                const invalid = Object.keys(rules).filter(function (id) {
                    return !check(id);
                });

                if (invalid.length) {
                    document.getElementById(invalid[0]).focus();
                }

                return invalid.length === 0;
            },

            clear: function () {
                Object.keys(rules).forEach(function (id) {
                    app.setError(document.getElementById(id), "");
                });
            }
        };
    };

    /* ----- Integrity check for saved bookings ----- */

    app.cleanBooking = function (raw) {
        if (!raw || typeof raw !== "object") {
            return null;
        }

        const rules = app.rules;
        const textFields = [
            "id", "createdAt", "fullName", "email", "phone", "location",
            "eventType", "packageName", "eventDate", "eventTime",
            "budget", "requirements"
        ];

        const allStrings = textFields.every(function (key) {
            return typeof raw[key] === "string";
        });

        if (!allStrings || !Array.isArray(raw.services) || !Array.isArray(raw.customServices)) {
            return null;
        }

        const selected = app.findPackageByName(raw.packageName);
        const budgets = app.catalogue.budgetRanges.map(function (range) {
            return range.label;
        }).concat("", "Not Decided");

        const errors = [
            rules.name(raw.fullName),
            rules.email(raw.email),
            rules.phone(raw.phone),
            rules.location(raw.location),
            rules.eventTime(raw.eventTime),
            rules.guests(raw.guests),
            rules.requirements(raw.requirements)
        ];

        if (errors.some(Boolean) ||
            !/^EA-[A-Z0-9]+$/.test(raw.id) ||
            !isRealDate(raw.eventDate) ||
            !selected || !selected.types.includes(raw.eventType) ||
            !budgets.includes(raw.budget)) {
            return null;
        }

        const clean = {};

        textFields.forEach(function (key) {
            clean[key] = raw[key];
        });

        clean.guests = Number(raw.guests);

        clean.services = Array.from(new Set(raw.services)).filter(function (id) {
            return app.findService(id) !== null;
        });

        clean.customServices = raw.customServices.filter(function (name) {
            return typeof name === "string" && !rules.serviceName(name);
        }).slice(0, app.catalogue.limits.maxCustomServices);

        return clean;
    };

    app.loadBookings = function () {
        const saved = app.getList(app.keys.bookings);
        const bookings = saved.map(app.cleanBooking).filter(Boolean);

        return { bookings: bookings, rejected: saved.length - bookings.length };
    };

    app.rememberPackage = function (id) {
        const selected = app.findPackageById(id);

        if (selected) {
            app.storage.set(app.keys.selectedPackage, {
                id: selected.id,
                name: selected.name,
                basePrice: selected.basePrice,
                perGuest: selected.perGuest,
                selectedAt: new Date().toISOString()
            });
        }
    };

    app.recallPackage = function () {
        const saved = app.storage.get(app.keys.selectedPackage);
        return saved ? app.findPackageById(saved.id) : null;
    };

    /* ----- Image upload helpers ----- */

    app.imageTypes = Object.freeze(["image/jpeg", "image/png", "image/webp"]);
    app.maxImageBytes = 5 * 1024 * 1024;
    app.jpegPrefix = "data:image/jpeg;base64,";

    app.isSafeImage = function (value) {
        return typeof value === "string" &&
            value.startsWith(app.jpegPrefix) &&
            /^[A-Za-z0-9+/=]+$/.test(value.slice(app.jpegPrefix.length));
    };

    // Returns an error message, or "" when the file can be used
    app.checkImageFile = function (file) {
        if (!app.imageTypes.includes(file.type)) {
            return "Please choose a JPG, PNG or WebP image.";
        }

        return file.size > app.maxImageBytes ? "The image is too large. Choose one under 5 MB." : "";
    };

    app.resizeImage = function (file, size, done) {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = function () {
            const side = Math.min(image.width, image.height);
            const canvas = document.createElement("canvas");

            canvas.width = size;
            canvas.height = size;
            canvas.getContext("2d").drawImage(
                image,
                (image.width - side) / 2, (image.height - side) / 2, side, side,
                0, 0, size, size);

            URL.revokeObjectURL(url);
            done(canvas.toDataURL("image/jpeg", 0.85));
        };

        image.onerror = function () {
            URL.revokeObjectURL(url);
            done(null);
        };

        image.src = url;
    };

}(window.EventAura));