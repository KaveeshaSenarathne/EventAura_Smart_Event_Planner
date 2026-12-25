/* =============================================================================
   BOOKING PAGE: This includes Validation, budget calculator, live summary, 
   adding and removing dynamic services, and saving to Local Storage.
================================================================================= */

(function (app) {
    "use strict";

    const form = document.getElementById("bookingForm");

    if (!form) {
        return;
    }

    function byId(id) {
        return document.getElementById(id);
    }

    const message = byId("bookingMessage");
    const serviceSelect = byId("serviceSelect");
    const serviceList = byId("serviceList");
    const customInput = byId("customService");

    // Fields saved in the draft
    const FIELD_IDS = [
        "fullName", "email", "phone", "location", "eventType", "package",
        "eventDate", "eventTime", "guests", "budget", "requirements"
    ];

    // Services chosen for the current booking
    let services = [];
    let customServices = [];

    byId("eventDate").min = app.dateString(1);
    byId("eventDate").max = app.dateString(730);

    /* ----- Validation ----- */

    function packageRule(value) {
        const selected = app.findPackageByName(value);
        const eventType = byId("eventType").value;

        if (!selected) {
            return "Please select a valid package.";
        }

        if (eventType && !selected.types.includes(eventType)) {
            return "This package is not offered for the chosen event type. " +
                "Choose a matching, Premium or Custom package.";
        }

        return "";
    }

    const validator = app.validateForm(form, {
        fullName: app.rules.name,
        email: app.rules.email,
        phone: app.rules.phone,
        location: app.rules.location,
        eventType: app.rules.oneOf(app.catalogue.eventTypes, "event type"),
        package: packageRule,
        eventDate: app.rules.eventDate,
        eventTime: app.rules.eventTime,
        guests: app.rules.guests,
        requirements: app.rules.requirements,
        terms: function (checked) {
            return checked === "true" ? "" : "Please tick the box to confirm.";
        }
    });

    byId("eventType").addEventListener("change", function () {
        const packageField = byId("package");

        if (packageField.value) {
            app.setError(packageField, packageRule(packageField.value));
        }
    });

    /* ----- Add and remove event services ----- */

    function fillServiceOptions() {
        serviceSelect.replaceChildren(new Option("Choose a service", ""));

        app.catalogue.services.forEach(function (service) {
            if (!services.includes(service.id)) {
                const price = app.formatMoney(service.price) +
                    (service.perGuest ? " per guest" : "");

                serviceSelect.add(new Option(service.name + " - " + price, service.id));
            }
        });
    }

    function createServiceItem(label, onRemove) {
        const item = app.createElement("li", "service-item");
        const button = app.createElement("button", "remove-service", "Remove");

        button.type = "button";
        button.setAttribute("aria-label", "Remove " + label);
        button.addEventListener("click", function () {
            onRemove();
            refresh();
            serviceSelect.focus();
        });

        item.append(app.createElement("span", "", label), button);
        return item;
    }

    function renderServices() {
        serviceList.replaceChildren();

        services.forEach(function (id) {
            serviceList.appendChild(createServiceItem(app.findService(id).name, function () {
                services = services.filter(function (other) {
                    return other !== id;
                });
            }));
        });

        customServices.forEach(function (name, index) {
            serviceList.appendChild(createServiceItem(name + " (custom request)", function () {
                customServices.splice(index, 1);
            }));
        });

        byId("noServices").hidden = serviceList.children.length > 0;
        fillServiceOptions();
    }

    byId("addService").addEventListener("click", function () {
        const service = app.findService(serviceSelect.value);

        if (!service || services.includes(service.id)) {
            app.setError(serviceSelect, "Choose a service to add.");
            return;
        }

        app.setError(serviceSelect, "");
        services.push(service.id);
        refresh();
    });

    function addCustomService() {
        const name = customInput.value.trim();
        let error = app.rules.serviceName(name);

        if (!error && customServices.length >= app.catalogue.limits.maxCustomServices) {
            error = "You can add up to " + app.catalogue.limits.maxCustomServices +
                " custom services.";
        }

        if (!error && customServices.some(function (other) {
            return other.toLowerCase() === name.toLowerCase();
        })) {
            error = "That service is already in your list.";
        }

        app.setError(customInput, error);

        if (!error) {
            customServices.push(name);
            customInput.value = "";
            refresh();
        }
    }

    byId("addCustomService").addEventListener("click", addCustomService);

    customInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            event.preventDefault(); // do not submit the whole form
            addCustomService();
        }
    });

    /* ----- Live booking summary and budget estimate ----- */

    function updateSummary() {
        const guestsText = byId("guests").value;
        const guests = app.rules.guests(guestsText) ? 0 : Number(guestsText);
        const packageName = byId("package").value;
        const estimate = app.calculateEstimate(packageName, guests, services);

        const details = [
            ["Name", byId("fullName").value],
            ["Event type", byId("eventType").value],
            ["Package", packageName],
            ["Date", byId("eventDate").value],
            ["Time", byId("eventTime").value],
            ["Location", byId("location").value],
            ["Guests", guests ? String(guests) : ""],
            ["Custom requests", customServices.join(", ")]
        ];

        const detailList = byId("summaryDetails");
        detailList.replaceChildren();

        details.forEach(function (detail) {
            const row = app.createElement("div", "summary-row");

            row.append(
                app.createElement("dt", "", detail[0]),
                app.createElement("dd", "", detail[1].trim() || "-")
            );
            detailList.appendChild(row);
        });

        const costList = byId("summaryCosts");
        costList.replaceChildren();

        estimate.lines.forEach(function (line) {
            const row = app.createElement("li", "summary-row");

            row.append(
                app.createElement("span", "", line.label),
                app.createElement("span", "", app.formatMoney(line.amount))
            );
            costList.appendChild(row);
        });

        byId("summaryTotal").textContent = app.formatMoney(estimate.total);

        // Compare the estimate with the customer's budget
        const range = app.catalogue.budgetRanges.find(function (item) {
            return item.label === byId("budget").value;
        });
        const warning = byId("budgetWarning");

        warning.hidden = !(range && estimate.total > range.max);
        warning.textContent = warning.hidden ? "" :
            "This estimate is above your selected budget. Try removing a service " +
            "or choosing another package.";
    }

    /* ----- Local Storage: draft, saved details, package ----- */

    function readFields() {
        const data = {};

        FIELD_IDS.forEach(function (id) {
            data[id] = byId(id).value;
        });

        return data;
    }

    function saveDraft() {
        const draft = readFields();

        draft.services = services;
        draft.customServices = customServices;

        app.storage.set(app.keys.draft, draft);
    }

    function fillFields(data, ids) {
        ids.forEach(function (id) {
            if (typeof data[id] === "string") {
                byId(id).value = data[id].slice(0, 500);
            }
        });
    }

    function restoreDraft() {
        const draft = app.storage.get(app.keys.draft);

        if (!draft || typeof draft !== "object") {
            return false;
        }

        fillFields(draft, FIELD_IDS);

        if (Array.isArray(draft.services)) {
            services = Array.from(new Set(draft.services)).filter(function (id) {
                return app.findService(id) !== null;
            });
        }

        if (Array.isArray(draft.customServices)) {
            customServices = draft.customServices.filter(function (name) {
                return typeof name === "string" && !app.rules.serviceName(name);
            }).slice(0, app.catalogue.limits.maxCustomServices);
        }

        return true;
    }

    function refresh() {
        renderServices();
        updateSummary();
        saveDraft();
    }

    function onFieldChange(event) {
        if (!FIELD_IDS.includes(event.target.id)) {
            return;
        }

        app.showMessage(message, "");
        updateSummary();
        saveDraft();
    }

    form.addEventListener("input", onFieldChange);
    form.addEventListener("change", onFieldChange);

    byId("package").addEventListener("change", function () {
        const selected = app.findPackageByName(byId("package").value);

        if (selected) {
            app.rememberPackage(selected.id);
        }
    });

    byId("useSaved").addEventListener("click", function () {
        const profile = app.storage.get(app.keys.profile);
        const bookings = app.loadBookings().bookings;
        const latest = bookings[bookings.length - 1];
        const source = profile && typeof profile === "object" ? profile : latest;

        if (!source) {
            app.showMessage(byId("draftMessage"), "No saved details were found on this device.", true);
            return;
        }

        fillFields(source, ["fullName", "email", "phone", "location"]);
        updateSummary();
        saveDraft();
        app.showMessage(byId("draftMessage"), "Your saved details have been filled in.");
    });

    function resetForm() {
        form.reset();
        services = [];
        customServices = [];
        customInput.value = "";
        validator.clear();
        app.setError(serviceSelect, "");
        app.setError(customInput, "");
        renderServices();
        updateSummary();
        app.storage.remove(app.keys.draft);
    }

    byId("clearForm").addEventListener("click", function () {
        resetForm();
        app.showMessage(message, "");
        app.showMessage(byId("draftMessage"), "The form has been cleared.");
    });

    /* ----- Submit ----- */

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!validator.validate()) {
            app.showMessage(message, "Please correct the highlighted fields.", true);
            return;
        }

        const data = readFields();

        Object.keys(data).forEach(function (key) {
            data[key] = data[key].trim();
        });

        const booking = app.cleanBooking({
            id: "EA-" + Date.now().toString(36).toUpperCase(),
            createdAt: new Date().toISOString(),
            fullName: data.fullName,
            email: data.email,
            phone: data.phone,
            location: data.location,
            eventType: data.eventType,
            packageName: data.package,
            eventDate: data.eventDate,
            eventTime: data.eventTime,
            guests: data.guests,
            budget: data.budget,
            requirements: data.requirements,
            services: services,
            customServices: customServices
        });

        if (!booking) {
            app.showMessage(message, "Some information is not valid. Please check the form.", true);
            return;
        }

        const bookings = app.loadBookings().bookings;
        bookings.push(booking);

        if (!app.storage.set(app.keys.bookings, bookings)) {
            app.showMessage(message, "Your browser blocked saving. The booking was not saved.", true);
            return;
        }

        app.rememberPackage(app.findPackageByName(booking.packageName).id);
        resetForm();
        app.showMessage(byId("draftMessage"), "");
        const success = "Booking request " + booking.id +
            " was submitted successfully and saved on this device. You can view it under My Profile.";

        app.showMessage(message, success);
        window.alert(success);
    });

    /* ----- Page start ----- */

    const restored = restoreDraft();

    // A package chosen on the Packages page takes priority
    const requestedId = new URLSearchParams(window.location.search).get("package");
    const preselected = app.findPackageById(requestedId) ||
        (byId("package").value ? null : app.recallPackage());

    if (preselected) {
        byId("package").value = preselected.name;
        app.rememberPackage(preselected.id);

        const eventType = byId("eventType");

        if (!preselected.types.includes(eventType.value)) {
            // Fill in the event type only when the package has an obvious one
            eventType.value = preselected.types.length < app.catalogue.eventTypes.length
                ? preselected.types[0]
                : eventType.value;
        }
    }

    if (restored) {
        app.showMessage(byId("draftMessage"),
            "Your unfinished booking was restored. Use Clear Form to start again.");
    }

    renderServices();
    updateSummary();

}(window.EventAura));
