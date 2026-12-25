window.EventAura = window.EventAura || {};

(function (app) {
    "use strict";

    function deepFreeze(object) {
        Object.values(object).forEach(function (value) {
            if (value && typeof value === "object") {
                deepFreeze(value);
            }
        });

        return Object.freeze(object);
    }

    const ALL_TYPES = [
        "Wedding", "Birthday Party", "Corporate Event",
        "Engagement", "Other"
    ];

    app.catalogue = deepFreeze({

        eventTypes: ALL_TYPES.slice(),

        packages: [
            {
                id: "wedding",
                name: "Dream Wedding Package",
                types: ["Wedding", "Engagement"],
                basePrice: 300000,
                perGuest: 2500
            },
            {
                id: "birthday",
                name: "Birthday Celebration Package",
                types: ["Birthday Party", "Baby Shower"],
                basePrice: 60000,
                perGuest: 1200
            },
            {
                id: "corporate",
                name: "Corporate Event Package",
                types: ["Corporate Event"],
                basePrice: 150000,
                perGuest: 1800
            },
            {
                id: "premium",
                name: "Premium Celebration Package",
                types: ALL_TYPES.slice(),
                basePrice: 550000,
                perGuest: 3500
            },
            {
                id: "custom",
                name: "Custom Package",
                types: ALL_TYPES.slice(),
                basePrice: 25000,
                perGuest: 1000
            }
        ],

        services: [
            { id: "photography", name: "Photography", price: 45000, perGuest: false },
            { id: "videography", name: "Videography", price: 60000, perGuest: false },
            { id: "catering", name: "Catering", price: 2000, perGuest: true },
            { id: "floral", name: "Extra Floral Decoration", price: 35000, perGuest: false },
            { id: "music", name: "DJ and Sound System", price: 30000, perGuest: false },
            { id: "cake", name: "Celebration Cake", price: 15000, perGuest: false },
            { id: "invitations", name: "Printed Invitations", price: 150, perGuest: true },
            { id: "transport", name: "Guest Transport", price: 25000, perGuest: false }
        ],

        // The labels match the options in the booking form
        budgetRanges: [
            { id: "low", label: "Below Rs. 100,000", min: 0, max: 99999 },
            { id: "medium", label: "Rs. 100,000 - 250,000", min: 100000, max: 250000 },
            { id: "high", label: "Rs. 250,000 - 500,000", min: 250001, max: 500000 },
            { id: "luxury", label: "Above Rs. 500,000", min: 500001, max: Infinity }
        ],

        limits: {
            minGuests: 1,
            maxGuests: 1000,
            maxCustomServices: 5
        }
    });

    app.findPackageById = function (id) {
        return app.catalogue.packages.find(function (item) {
            return item.id === id;
        }) || null;
    };

    app.findPackageByName = function (name) {
        return app.catalogue.packages.find(function (item) {
            return item.name === name;
        }) || null;
    };

    app.findService = function (id) {
        return app.catalogue.services.find(function (item) {
            return item.id === id;
        }) || null;
    };

    /* ----- Budget calculator -----
       Total = package base price
             + (package price per guest x guests)
             + additional services                      */

    app.calculateEstimate = function (packageName, guests, serviceIds) {
        const selected = app.findPackageByName(packageName);
        const limits = app.catalogue.limits;
        const count = Number.isInteger(guests) &&
            guests >= limits.minGuests &&
            guests <= limits.maxGuests ? guests : 0;

        const lines = [];

        if (selected) {
            lines.push({
                label: selected.name + " (base price)",
                amount: selected.basePrice
            });

            lines.push({
                label: "Guest charge (" + count + " x " + app.formatMoney(selected.perGuest) + ")",
                amount: selected.perGuest * count
            });
        }

        new Set(serviceIds).forEach(function (id) {
            const service = app.findService(id);

            if (service) {
                lines.push({
                    label: service.name + (service.perGuest ? " (per guest)" : ""),
                    amount: service.perGuest ? service.price * count : service.price
                });
            }
        });

        const total = lines.reduce(function (sum, line) {
            return sum + line.amount;
        }, 0);

        return { lines: lines, total: total };
    };

    app.formatMoney = function (amount) {
        return "Rs. " + Number(amount).toLocaleString("en-LK");
    };

}(window.EventAura));
