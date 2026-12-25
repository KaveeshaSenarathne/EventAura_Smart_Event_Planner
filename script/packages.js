/* ==========================================================
   Prices, search and filter, remembering the chosen package.
========================================================== */

(function (app) {
    "use strict";

    const form = document.getElementById("packageFilter");

    if (!form) {
        return;
    }

    const keyword = document.getElementById("searchText");
    const typeFilter = document.getElementById("filterType");
    const budgetFilter = document.getElementById("filterBudget");
    const count = document.getElementById("resultCount");
    const noResults = document.getElementById("noResults");
    const cards = Array.from(document.querySelectorAll(".package-card[data-package]"));

    app.catalogue.eventTypes.forEach(function (type) {
        typeFilter.add(new Option(type, type));
    });

    app.catalogue.budgetRanges.forEach(function (range) {
        budgetFilter.add(new Option(range.label, range.id));
    });

    cards.forEach(function (card) {
        const item = app.findPackageById(card.dataset.package);
        const price = card.querySelector(".package-price span");
        const link = card.querySelector(".package-btn");

        price.textContent = "From " + app.formatMoney(item.basePrice) +
            " + " + app.formatMoney(item.perGuest) + " per guest";

        link.addEventListener("click", function () {
            app.rememberPackage(item.id);
        });
    });

    function applyFilters() {
        const words = keyword.value.trim().toLowerCase();
        const range = app.catalogue.budgetRanges.find(function (item) {
            return item.id === budgetFilter.value;
        });
        let visible = 0;

        cards.forEach(function (card) {
            const item = app.findPackageById(card.dataset.package);

            const matchesWords = !words || card.textContent.toLowerCase().includes(words);
            const matchesType = !typeFilter.value || item.types.includes(typeFilter.value);
            // Budget ranges are compared with the package starting price
            const matchesBudget = !range ||
                (item.basePrice >= range.min && item.basePrice <= range.max);

            card.hidden = !(matchesWords && matchesType && matchesBudget);
            visible += card.hidden ? 0 : 1;
        });

        count.textContent = "Showing " + visible + " of " + cards.length + " packages";
        noResults.hidden = visible > 0;
    }

    form.addEventListener("input", applyFilters);
    form.addEventListener("change", applyFilters);

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        applyFilters();
    });

    form.addEventListener("reset", function () {
        window.setTimeout(applyFilters, 0);
    });

    // Show the last package the customer selected
    const last = app.recallPackage();

    if (last) {
        const note = document.getElementById("lastSelected");
        note.textContent = "Your last selected package: " + last.name;
        note.hidden = false;
    }

    applyFilters();

}(window.EventAura));
