// server.ts
import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// src/data/mockData.ts
var DEMO_REFERENCE_DATE = "2026-12-26";
var DEMO_TARGET_DAY = "Saturday";
var AREAS = [
  "Hayatabad",
  "University Town",
  "Saddar",
  "Board Bazaar",
  "Cantt"
];
var CATEGORIES = [
  "BBQ",
  "Fast food",
  "Pizza",
  "Vegetarian",
  "Affordable",
  "Karahi & Desi",
  "Cafe & Platters",
  "Activity"
];
var INITIAL_MEMBERS = [
  {
    id: "mem-ali",
    name: "Ali",
    nameUr: "\u0639\u0644\u06CC",
    budget: 2e3,
    preferredCategory: "BBQ",
    preferredArea: "University Town",
    vegetarianOnly: false
  },
  {
    id: "mem-ahmed",
    name: "Ahmed",
    nameUr: "\u0627\u062D\u0645\u062F",
    budget: 1500,
    preferredCategory: "Fast food",
    preferredArea: "Hayatabad",
    vegetarianOnly: false
  },
  {
    id: "mem-sara",
    name: "Sara",
    nameUr: "\u0633\u0627\u0631\u06C1",
    budget: 1500,
    preferredCategory: "Vegetarian",
    preferredArea: "Saddar",
    vegetarianOnly: true
  },
  {
    id: "mem-hamza",
    name: "Hamza",
    nameUr: "\u062D\u0645\u0632\u06C1",
    budget: 2e3,
    preferredCategory: "Pizza",
    preferredArea: "University Town",
    vegetarianOnly: false
  },
  {
    id: "mem-bilal",
    name: "Bilal",
    nameUr: "\u0628\u0644\u0627\u0644",
    budget: 1500,
    preferredCategory: "Affordable",
    preferredArea: "Board Bazaar",
    vegetarianOnly: false
  }
];
var USMAN_MEMBER = {
  id: "mem-usman",
  name: "Usman",
  nameUr: "\u0639\u062B\u0645\u0627\u0646",
  budget: 1e3,
  preferredCategory: "Fast food",
  preferredArea: "Hayatabad",
  vegetarianOnly: false,
  isNew: true
};
var MOCK_MERCHANTS = [
  {
    id: "m-01",
    name: "University Town Grill",
    nameUr: "\u06CC\u0648\u0646\u06CC\u0648\u0631\u0633\u0679\u06CC \u0679\u0627\u0624\u0646 \u06AF\u0631\u0644",
    area: "University Town",
    primaryCategory: "BBQ",
    specialty: "Charcoal BBQ & Dedicated Veg Platters",
    specialtyUr: "\u0686\u0627\u0631\u06A9\u0648\u0644 \u0628\u0627\u0631\u0628\u06CC \u06A9\u06CC\u0648 \u0627\u0648\u0631 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u067E\u0644\u06CC\u0679\u0631\u0632"
  },
  {
    id: "m-02",
    name: "Crescent Oven",
    nameUr: "\u06A9\u0631\u06CC\u0633\u0646\u0679 \u0627\u0648\u0648\u0646",
    area: "University Town",
    primaryCategory: "Pizza",
    specialty: "Wood-Fired Pizzas & Garden Crusts",
    specialtyUr: "\u0644\u06A9\u0691\u06CC \u06A9\u06D2 \u062A\u0646\u062F\u0648\u0631 \u06A9\u0627 \u067E\u06CC\u0632\u0627 \u0627\u0648\u0631 \u0648\u06CC\u062C \u06A9\u0631\u0633\u0679"
  },
  {
    id: "m-03",
    name: "Hayatabad Bite Lab",
    nameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0628\u0627\u0626\u0679 \u0644\u06CC\u0628",
    area: "Hayatabad",
    primaryCategory: "Fast food",
    specialty: "Smash Burgers, Crispy Paneer & Combos",
    specialtyUr: "\u0633\u0645\u06CC\u0634 \u0628\u0631\u06AF\u0631\u060C \u06A9\u0631\u0633\u067E\u06CC \u067E\u0646\u06CC\u0631 \u0627\u0648\u0631 \u06A9\u0648\u0645\u0628\u0648\u0632"
  },
  {
    id: "m-04",
    name: "Board Bazaar Dastarkhwan",
    nameUr: "\u0628\u0648\u0631\u0688 \u0628\u0627\u0632\u0627\u0631 \u062F\u0633\u062A\u0631\u062E\u0648\u0627\u0646",
    area: "Board Bazaar",
    primaryCategory: "Affordable",
    specialty: "Student Thalis, Pulao & Lentil Bowls",
    specialtyUr: "\u0627\u0633\u0679\u0648\u0688\u0646\u0679 \u062A\u06BE\u0627\u0644\u06CC\u060C \u067E\u0644\u0627\u0624 \u0627\u0648\u0631 \u062F\u0627\u0644 \u0628\u0627\u0624\u0644"
  },
  {
    id: "m-05",
    name: "Saddar Spice House",
    nameUr: "\u0635\u062F\u0631 \u0627\u0633\u067E\u0627\u0626\u0633 \u06C1\u0627\u0624\u0633",
    area: "Saddar",
    primaryCategory: "Karahi & Desi",
    specialty: "Desi Handis, Daal Makhani & Naan",
    specialtyUr: "\u062F\u06CC\u0633\u06CC \u06C1\u0627\u0646\u0688\u06CC\u060C \u062F\u0627\u0644 \u0645\u06A9\u06BE\u0646\u06CC \u0627\u0648\u0631 \u0646\u0627\u0646"
  },
  {
    id: "m-06",
    name: "Cantt Charcoal & Greens",
    nameUr: "\u06A9\u06CC\u0646\u0679 \u0686\u0627\u0631\u06A9\u0648\u0644 \u0627\u06CC\u0646\u0688 \u06AF\u0631\u06CC\u0646\u0632",
    area: "Cantt",
    primaryCategory: "BBQ",
    specialty: "Courtyard Grills & Roasted Veg Skewers",
    specialtyUr: "\u06A9\u0648\u0631\u0679 \u06CC\u0627\u0631\u0688 \u06AF\u0631\u0644 \u0627\u0648\u0631 \u0633\u0628\u0632\u06CC \u0633\u06CC\u062E\u06CC\u06BA"
  },
  {
    id: "m-07",
    name: "Town Slice Co.",
    nameUr: "\u0679\u0627\u0624\u0646 \u0633\u0644\u0627\u0626\u0633 \u06A9\u0645\u067E\u0646\u06CC",
    area: "University Town",
    primaryCategory: "Pizza",
    specialty: "Thin-Crust Slices & Group Boxes",
    specialtyUr: "\u062A\u06BE\u0646 \u06A9\u0631\u0633\u0679 \u0633\u0644\u0627\u0626\u0633\u0632 \u0627\u0648\u0631 \u06AF\u0631\u0648\u067E \u0628\u0627\u06A9\u0633"
  },
  {
    id: "m-08",
    name: "Saddar Green Kitchen",
    nameUr: "\u0635\u062F\u0631 \u06AF\u0631\u06CC\u0646 \u06A9\u0686\u0646",
    area: "Saddar",
    primaryCategory: "Vegetarian",
    specialty: "Pure Vegetarian Wraps, Bowls & Salads",
    specialtyUr: "\u062E\u0627\u0644\u0635 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0631\u06CC\u067E\u0633\u060C \u0628\u0627\u0624\u0644\u0632 \u0627\u0648\u0631 \u0633\u0644\u0627\u062F"
  },
  {
    id: "m-09",
    name: "Hayatabad Street Bites",
    nameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0627\u0633\u0679\u0631\u06CC\u0679 \u0628\u0627\u0626\u0679\u0633",
    area: "Hayatabad",
    primaryCategory: "Fast food",
    specialty: "Budget Burgers, Loaded Fries & Shakes",
    specialtyUr: "\u0628\u062C\u0679 \u0628\u0631\u06AF\u0631\u060C \u0644\u0648\u0688\u0688 \u0641\u0631\u0627\u0626\u0632 \u0627\u0648\u0631 \u0634\u06CC\u06A9\u0633"
  },
  {
    id: "m-10",
    name: "Board Bazaar Tandoor",
    nameUr: "\u0628\u0648\u0631\u0688 \u0628\u0627\u0632\u0627\u0631 \u062A\u0646\u062F\u0648\u0631",
    area: "Board Bazaar",
    primaryCategory: "Affordable",
    specialty: "Clay-Oven Naans, Sabzi & Tea Combos",
    specialtyUr: "\u062A\u0646\u062F\u0648\u0631\u06CC \u0646\u0627\u0646\u060C \u0633\u0628\u0632\u06CC \u0627\u0648\u0631 \u0686\u0627\u0626\u06D2 \u06A9\u0648\u0645\u0628\u0648"
  },
  {
    id: "m-11",
    name: "Cantt Courtyard Cafe",
    nameUr: "\u06A9\u06CC\u0646\u0679 \u06A9\u0648\u0631\u0679 \u06CC\u0627\u0631\u0688 \u06A9\u06CC\u0641\u06D2",
    area: "Cantt",
    primaryCategory: "Cafe & Platters",
    specialty: "Artisan Platters, Pasta & Mocktails",
    specialtyUr: "\u067E\u0644\u06CC\u0679\u0631\u0632\u060C \u067E\u0627\u0633\u062A\u0627 \u0627\u0648\u0631 \u0645\u0648\u06A9 \u0679\u06CC\u0644\u0632"
  },
  {
    id: "m-12",
    name: "Khyber Gate Roast",
    nameUr: "\u062E\u06CC\u0628\u0631 \u06AF\u06CC\u0679 \u0631\u0648\u0633\u0679",
    area: "Saddar",
    primaryCategory: "BBQ",
    specialty: "Classic Tikka, Seekh & Charcoal Chops",
    specialtyUr: "\u06A9\u0644\u0627\u0633\u06A9 \u062A\u06A9\u06C1\u060C \u0633\u06CC\u062E \u06A9\u0628\u0627\u0628 \u0627\u0648\u0631 \u0686\u0627\u067E\u0633"
  },
  {
    id: "m-13",
    name: "Hayatabad Strike Zone Bowling",
    nameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0627\u0633\u0679\u0631\u0627\u0626\u06CC\u06A9 \u0632\u0648\u0646 \u0628\u0627\u0624\u0644\u0646\u06AF",
    area: "Hayatabad",
    primaryCategory: "Activity",
    specialty: "Bowling Lanes, Arcade & Snack Bar",
    specialtyUr: "\u0628\u0627\u0624\u0644\u0646\u06AF \u0644\u06CC\u0646\u0632\u060C \u0622\u0631\u06A9\u06CC\u0688 \u0627\u0648\u0631 \u0627\u0633\u0646\u06CC\u06A9 \u0628\u0627\u0631"
  },
  {
    id: "m-14",
    name: "Cantt Quest Escape Lounge",
    nameUr: "\u06A9\u06CC\u0646\u0679 \u06A9\u0648\u06CC\u0633\u0679 \u0627\u0633\u06A9\u06CC\u067E \u0644\u0627\u0624\u0646\u062C",
    area: "Cantt",
    primaryCategory: "Activity",
    specialty: "Group Escape Rooms & Board Games",
    specialtyUr: "\u06AF\u0631\u0648\u067E \u0627\u0633\u06A9\u06CC\u067E \u0631\u0648\u0645\u0632 \u0627\u0648\u0631 \u0628\u0648\u0631\u0688 \u06AF\u06CC\u0645\u0632"
  }
];
var MOCK_OFFERS = [
  // --- ELIGIBLE / STRONG CANDIDATES ---
  {
    id: "off-01",
    merchantId: "m-01",
    merchantName: "University Town Grill",
    merchantNameUr: "\u06CC\u0648\u0646\u06CC\u0648\u0631\u0633\u0679\u06CC \u0679\u0627\u0624\u0646 \u06AF\u0631\u0644",
    name: "Saturday Friends Feast (BBQ & Veg Combo)",
    nameUr: "\u06C1\u0641\u062A\u06C1 \u0641\u0631\u06CC\u0646\u0688\u0632 \u0641\u06CC\u0633\u0679 (\u0628\u0627\u0631\u0628\u06CC \u06A9\u06CC\u0648 \u0627\u0648\u0631 \u0648\u06CC\u062C \u06A9\u0648\u0645\u0628\u0648)",
    area: "University Town",
    category: "BBQ",
    basePricePerPerson: 1600,
    discountType: "group",
    discountValue: 25,
    minSpend: 6e3,
    maxDiscount: 2400,
    minGroupSize: 4,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2026-12-31",
    exclusions: "Not valid on takeaway delivery apps",
    exclusionsUr: "\u0688\u06CC\u0644\u06CC\u0648\u0631\u06CC \u0627\u06CC\u067E\u0633 \u067E\u0631 \u0644\u0627\u06AF\u0648 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 18,
    redemptionLimit: 60,
    description: "Mixed charcoal BBQ platter with a dedicated grilled paneer & herb veg platter for vegetarian guests.",
    descriptionUr: "\u0645\u06A9\u0633 \u0686\u0627\u0631\u06A9\u0648\u0644 \u0628\u0627\u0631\u0628\u06CC \u06A9\u06CC\u0648 \u067E\u0644\u06CC\u0679\u0631 \u0627\u0648\u0631 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0645\u06C1\u0645\u0627\u0646\u0648\u06BA \u06A9\u06D2 \u0644\u06CC\u06D2 \u0639\u0644\u06CC\u062D\u062F\u06C1 \u06AF\u0631\u0644\u0688 \u067E\u0646\u06CC\u0631 \u0627\u0648\u0631 \u0648\u06CC\u062C \u067E\u0644\u06CC\u0679\u0631\u06D4"
  },
  {
    id: "off-02",
    merchantId: "m-02",
    merchantName: "Crescent Oven",
    merchantNameUr: "\u06A9\u0631\u06CC\u0633\u0646\u0679 \u0627\u0648\u0648\u0646",
    name: "University Town Pizza & Veg Night",
    nameUr: "\u06CC\u0648\u0646\u06CC\u0648\u0631\u0633\u0679\u06CC \u0679\u0627\u0624\u0646 \u067E\u06CC\u0632\u0627 \u0627\u0648\u0631 \u0648\u06CC\u062C \u0646\u0627\u0626\u0679",
    area: "University Town",
    category: "Pizza",
    basePricePerPerson: 1650,
    discountType: "percent",
    discountValue: 20,
    minSpend: 5e3,
    maxDiscount: 1800,
    validDays: ["Thursday", "Friday", "Saturday", "Sunday"],
    expiry: "2027-01-10",
    exclusions: "Excludes imported cheese crust upgrades",
    exclusionsUr: "\u0627\u0645\u067E\u0648\u0631\u0679\u0688 \u0686\u06CC\u0632 \u06A9\u0631\u0633\u0679 \u0627\u067E \u06AF\u0631\u06CC\u0688 \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 22,
    redemptionLimit: 80,
    description: "Choice of wood-fired pizzas including roasted garden vegetarian pie, garlic bread, and pitchers.",
    descriptionUr: "\u0648\u0648\u0688 \u0641\u0627\u0626\u0631\u0688 \u067E\u06CC\u0632\u0627 \u0628\u0634\u0645\u0648\u0644 \u06AF\u0627\u0631\u0688\u0646 \u0648\u06CC\u062C\u06CC\u0679\u06CC\u0631\u06CC\u0646 \u067E\u06CC\u0632\u0627\u060C \u06AF\u0627\u0631\u0644\u06A9 \u0628\u0631\u06CC\u0688 \u0627\u0648\u0631 \u0688\u0631\u0646\u06A9\u0633\u06D4"
  },
  {
    id: "off-03",
    merchantId: "m-03",
    merchantName: "Hayatabad Bite Lab",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0628\u0627\u0626\u0679 \u0644\u06CC\u0628",
    name: "Group Smash & Crispy Paneer Combo",
    nameUr: "\u06AF\u0631\u0648\u067E \u0633\u0645\u06CC\u0634 \u0627\u0648\u0631 \u06A9\u0631\u0633\u067E\u06CC \u067E\u0646\u06CC\u0631 \u06A9\u0648\u0645\u0628\u0648",
    area: "Hayatabad",
    category: "Fast food",
    basePricePerPerson: 1160,
    discountType: "group",
    discountValue: 25,
    minSpend: 4500,
    maxDiscount: 1800,
    minGroupSize: 4,
    validDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    expiry: "2027-01-15",
    exclusions: "Dine-in group table required",
    exclusionsUr: "\u0688\u0627\u0626\u0646 \u0627\u0646 \u06AF\u0631\u0648\u067E \u0679\u06CC\u0628\u0644 \u0636\u0631\u0648\u0631\u06CC \u06C1\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 12,
    redemptionLimit: 100,
    description: "Value fast-food group bundle with beef/chicken smash burgers, crispy paneer veg burger, fries, and drinks.",
    descriptionUr: "\u0628\u062C\u0679 \u0641\u0627\u0633\u0679 \u0641\u0648\u0688 \u06AF\u0631\u0648\u067E \u0628\u0646\u0688\u0644: \u0633\u0645\u06CC\u0634 \u0628\u0631\u06AF\u0631\u060C \u06A9\u0631\u0633\u067E\u06CC \u067E\u0646\u06CC\u0631 \u0648\u06CC\u062C \u0628\u0631\u06AF\u0631\u060C \u0641\u0631\u0627\u0626\u0632 \u0627\u0648\u0631 \u0645\u0634\u0631\u0648\u0628\u0627\u062A\u06D4"
  },
  {
    id: "off-04",
    merchantId: "m-04",
    merchantName: "Board Bazaar Dastarkhwan",
    merchantNameUr: "\u0628\u0648\u0631\u0688 \u0628\u0627\u0632\u0627\u0631 \u062F\u0633\u062A\u0631\u062E\u0648\u0627\u0646",
    name: "Student Value Platter & Veg Bowl",
    nameUr: "\u0627\u0633\u0679\u0648\u0688\u0646\u0679 \u0648\u06CC\u0644\u06CC\u0648 \u067E\u0644\u06CC\u0679\u0631 \u0627\u0648\u0631 \u0648\u06CC\u062C \u0628\u0627\u0624\u0644",
    area: "Board Bazaar",
    category: "Affordable",
    basePricePerPerson: 1150,
    discountType: "fixed",
    discountValue: 1320,
    minSpend: 4e3,
    maxDiscount: 1500,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-01-20",
    exclusions: "No split voucher stacking",
    exclusionsUr: "\u0627\u06CC\u06A9 \u0633\u0627\u062A\u06BE \u062F\u0648 \u0648\u0627\u0624\u0686\u0631 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u0646\u06C1\u06CC\u06BA \u06C1\u0648 \u0633\u06A9\u062A\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 27,
    redemptionLimit: 90,
    description: "Hearty affordable student feast with pulao, chicken karahi share, and separate masala veg bowl.",
    descriptionUr: "\u0633\u0633\u062A\u0627 \u0627\u0633\u0679\u0648\u0688\u0646\u0679 \u062F\u0633\u062A\u0631\u062E\u0648\u0627\u0646: \u067E\u0644\u0627\u0624\u060C \u0686\u06A9\u0646 \u06A9\u0691\u0627\u06C1\u06CC \u0627\u0648\u0631 \u0639\u0644\u06CC\u062D\u062F\u06C1 \u0645\u0635\u0627\u0644\u062D\u06C1 \u0633\u0628\u0632\u06CC \u0628\u0627\u0624\u0644\u06D4"
  },
  {
    id: "off-05",
    merchantId: "m-05",
    merchantName: "Saddar Spice House",
    merchantNameUr: "\u0635\u062F\u0631 \u0627\u0633\u067E\u0627\u0626\u0633 \u06C1\u0627\u0624\u0633",
    name: "Weekend Karahi & Daal Makhani Share",
    nameUr: "\u0648\u06CC\u06A9 \u0627\u06CC\u0646\u0688 \u06A9\u0691\u0627\u06C1\u06CC \u0627\u0648\u0631 \u062F\u0627\u0644 \u0645\u06A9\u06BE\u0646\u06CC \u0634\u06CC\u0626\u0631",
    area: "Saddar",
    category: "Karahi & Desi",
    basePricePerPerson: 1180,
    discountType: "percent",
    discountValue: 18,
    minSpend: 4200,
    maxDiscount: 1300,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-12",
    exclusions: "Excludes bottled mineral water",
    exclusionsUr: "\u0628\u0648\u062A\u0644 \u0628\u0646\u062F \u067E\u0627\u0646\u06CC \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 15,
    redemptionLimit: 70,
    description: "Desi family-style share with fresh garlic naan, chicken handi, and creamy vegetarian daal makhani.",
    descriptionUr: "\u062A\u0627\u0632\u06C1 \u06AF\u0627\u0631\u0644\u06A9 \u0646\u0627\u0646\u060C \u0686\u06A9\u0646 \u06C1\u0627\u0646\u0688\u06CC \u0627\u0648\u0631 \u06A9\u0631\u06CC\u0645\u06CC \u062F\u0627\u0644 \u0645\u06A9\u06BE\u0646\u06CC \u06A9\u0627 \u0645\u0634\u062A\u0631\u06A9\u06C1 \u06A9\u06BE\u0627\u0646\u0627\u06D4"
  },
  {
    id: "off-06",
    merchantId: "m-06",
    merchantName: "Cantt Charcoal & Greens",
    merchantNameUr: "\u06A9\u06CC\u0646\u0679 \u0686\u0627\u0631\u06A9\u0648\u0644 \u0627\u06CC\u0646\u0688 \u06AF\u0631\u06CC\u0646\u0632",
    name: "Courtyard Grill + Free Sides & Drinks",
    nameUr: "\u06A9\u0648\u0631\u0679 \u06CC\u0627\u0631\u0688 \u06AF\u0631\u0644 + \u0645\u0641\u062A \u0633\u0627\u0626\u06CC\u0688\u0632 \u0627\u0648\u0631 \u0688\u0631\u0646\u06A9\u0633",
    area: "Cantt",
    category: "BBQ",
    basePricePerPerson: 1700,
    discountType: "free_item",
    discountValue: 1100,
    minSpend: 6500,
    maxDiscount: 1100,
    freeItemLabel: "Free mezze sides & 2L mint lemonade",
    freeItemLabelUr: "\u0645\u0641\u062A \u0633\u0627\u0626\u06CC\u0688 \u0688\u0634\u0632 \u0627\u0648\u0631 2 \u0644\u06CC\u0679\u0631 \u0645\u0646\u0679 \u0644\u06CC\u0645\u0648\u0646\u06CC\u0688",
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-01-08",
    exclusions: "Valid for dine-in only before 11 PM",
    exclusionsUr: "\u0631\u0627\u062A 11 \u0628\u062C\u06D2 \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u0688\u0627\u0626\u0646 \u0627\u0646 \u06A9\u06D2 \u0644\u06CC\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 9,
    redemptionLimit: 50,
    description: "Premium grill platter with charred vegetable skewers plus complimentary mezze starter and drinks.",
    descriptionUr: "\u06AF\u0631\u0644\u0688 \u067E\u0644\u06CC\u0679\u0631\u060C \u0633\u0628\u0632\u06CC \u0633\u06CC\u062E\u06CC\u06BA\u060C \u0645\u0641\u062A \u0645\u06CC\u0632\u06CC \u0627\u0633\u0679\u0627\u0631\u0679\u0631 \u0627\u0648\u0631 \u0688\u0631\u0646\u06A9\u0633\u06D4"
  },
  {
    id: "off-07",
    merchantId: "m-07",
    merchantName: "Town Slice Co.",
    merchantNameUr: "\u0679\u0627\u0624\u0646 \u0633\u0644\u0627\u0626\u0633 \u06A9\u0645\u067E\u0646\u06CC",
    name: "BOGO Large Classic & Veggie Pizzas",
    nameUr: "\u0628\u0627\u0626\u06CC \u0648\u0646 \u06AF\u06CC\u0679 \u0648\u0646 \u0644\u0627\u0631\u062C \u06A9\u0644\u0627\u0633\u06A9 \u0627\u0648\u0631 \u0648\u06CC\u062C \u067E\u06CC\u0632\u0627",
    area: "University Town",
    category: "Pizza",
    basePricePerPerson: 1520,
    discountType: "BOGO",
    discountValue: 100,
    minSpend: 5500,
    maxDiscount: 1550,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-18",
    exclusions: "Cap of Rs 1,550 total BOGO discount per table",
    exclusionsUr: "\u0641\u06CC \u0679\u06CC\u0628\u0644 \u0632\u06CC\u0627\u062F\u06C1 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 1,550 \u0631\u0648\u067E\u06D2 \u0631\u0639\u0627\u06CC\u062A",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 31,
    redemptionLimit: 60,
    description: "Buy one get one free on large thin-crust pizzas including vegetarian farmhouse option.",
    descriptionUr: "\u0644\u0627\u0631\u062C \u062A\u06BE\u0646 \u06A9\u0631\u0633\u0679 \u067E\u06CC\u0632\u0627 \u067E\u0631 \u0627\u06CC\u06A9 \u062E\u0631\u06CC\u062F\u06CC\u06BA \u0627\u06CC\u06A9 \u0645\u0641\u062A\u060C \u0648\u06CC\u062C \u0641\u0627\u0631\u0645 \u06C1\u0627\u0624\u0633 \u062F\u0633\u062A\u06CC\u0627\u0628\u06D4"
  },
  {
    id: "off-08",
    merchantId: "m-08",
    merchantName: "Saddar Green Kitchen",
    merchantNameUr: "\u0635\u062F\u0631 \u06AF\u0631\u06CC\u0646 \u06A9\u0686\u0646",
    name: "Pure Veg & Falafel Group Spread",
    nameUr: "\u062E\u0627\u0644\u0635 \u0648\u06CC\u062C \u0627\u0648\u0631 \u0641\u0644\u0627\u0641\u0644 \u06AF\u0631\u0648\u067E \u0633\u067E\u0631\u06CC\u0688",
    area: "Saddar",
    category: "Vegetarian",
    basePricePerPerson: 1140,
    discountType: "fixed",
    discountValue: 1150,
    minSpend: 4e3,
    maxDiscount: 1200,
    validDays: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    expiry: "2027-01-25",
    exclusions: "100% plant-forward menu",
    exclusionsUr: "\u0645\u06A9\u0645\u0644 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0645\u06CC\u0646\u0648",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 14,
    redemptionLimit: 75,
    description: "Mediterranean bowls, crispy falafel wraps, hummus platters, and fresh mint coolers for everyone.",
    descriptionUr: "\u0645\u06CC\u0688\u06CC\u0679\u0631\u06CC\u0646\u06CC\u0646 \u0628\u0627\u0624\u0644\u0632\u060C \u06A9\u0631\u0633\u067E\u06CC \u0641\u0644\u0627\u0641\u0644 \u0631\u06CC\u067E\u0633\u060C \u062D\u0645\u0633 \u0627\u0648\u0631 \u062A\u0627\u0632\u06C1 \u0645\u0646\u0679 \u06A9\u0648\u0644\u0631\u06D4"
  },
  {
    id: "off-09",
    merchantId: "m-09",
    merchantName: "Hayatabad Street Bites",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0627\u0633\u0679\u0631\u06CC\u0679 \u0628\u0627\u0626\u0679\u0633",
    name: "Squad Burger Box + Free Loaded Fries",
    nameUr: "\u0627\u0633\u06A9\u0648\u0627\u0688 \u0628\u0631\u06AF\u0631 \u0628\u0627\u06A9\u0633 + \u0645\u0641\u062A \u0644\u0648\u0688\u0688 \u0641\u0631\u0627\u0626\u0632",
    area: "Hayatabad",
    category: "Fast food",
    basePricePerPerson: 1100,
    discountType: "free_item",
    discountValue: 900,
    minSpend: 4e3,
    maxDiscount: 900,
    freeItemLabel: "Free jumbo cheese & jalape\xF1o fries tray",
    freeItemLabelUr: "\u0645\u0641\u062A \u062C\u0645\u0628\u0648 \u0686\u06CC\u0632 \u0627\u0648\u0631 \u0641\u0631\u0627\u0626\u0632 \u0679\u0631\u06D2",
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-01-30",
    exclusions: "Single bill settlement per group",
    exclusionsUr: "\u067E\u0648\u0631\u06CC \u06AF\u0631\u0648\u067E \u06A9\u0627 \u0627\u06CC\u06A9 \u0628\u0644 \u0644\u0627\u0632\u0645 \u06C1\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 20,
    redemptionLimit: 120,
    description: "Crispy chicken, classic beef, and veggie bean burgers with a free jumbo loaded fries tray.",
    descriptionUr: "\u06A9\u0631\u0633\u067E\u06CC \u0686\u06A9\u0646\u060C \u0628\u06CC\u0641 \u0627\u0648\u0631 \u0648\u06CC\u062C \u0628\u0631\u06AF\u0631 \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u0645\u0641\u062A \u062C\u0645\u0628\u0648 \u0641\u0631\u0627\u0626\u0632 \u0679\u0631\u06D2\u06D4"
  },
  {
    id: "off-10",
    merchantId: "m-10",
    merchantName: "Board Bazaar Tandoor",
    merchantNameUr: "\u0628\u0648\u0631\u0688 \u0628\u0627\u0632\u0627\u0631 \u062A\u0646\u062F\u0648\u0631",
    name: "Evening Naan, Sabzi & Tea Deal",
    nameUr: "\u0627\u06CC\u0648\u0646\u0646\u06AF \u0646\u0627\u0646\u060C \u0633\u0628\u0632\u06CC \u0627\u0648\u0631 \u0686\u0627\u0626\u06D2 \u0688\u06CC\u0644",
    area: "Board Bazaar",
    category: "Affordable",
    basePricePerPerson: 1080,
    discountType: "percent",
    discountValue: 15,
    minSpend: 3500,
    maxDiscount: 1100,
    validDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    expiry: "2027-02-01",
    exclusions: "Valid 5 PM \u2013 11:30 PM",
    exclusionsUr: "\u0634\u0627\u0645 5 \u062A\u0627 \u0631\u0627\u062A 11:30 \u0628\u062C\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 41,
    redemptionLimit: 150,
    description: "Budget-friendly tandoori platter with daal, mixed sabzi, kababs, garlic naan, and green tea.",
    descriptionUr: "\u06A9\u0641\u0627\u06CC\u062A\u06CC \u062A\u0646\u062F\u0648\u0631\u06CC \u067E\u0644\u06CC\u0679\u0631: \u062F\u0627\u0644\u060C \u0645\u06A9\u0633 \u0633\u0628\u0632\u06CC\u060C \u06A9\u0628\u0627\u0628\u060C \u06AF\u0627\u0631\u0644\u06A9 \u0646\u0627\u0646 \u0627\u0648\u0631 \u0642\u06C1\u0648\u06C1\u06D4"
  },
  {
    id: "off-11",
    merchantId: "m-11",
    merchantName: "Cantt Courtyard Cafe",
    merchantNameUr: "\u06A9\u06CC\u0646\u0679 \u06A9\u0648\u0631\u0679 \u06CC\u0627\u0631\u0688 \u06A9\u06CC\u0641\u06D2",
    name: "Saturday Cafe Pasta & Mocktail Combo",
    nameUr: "\u06C1\u0641\u062A\u06C1 \u06A9\u06CC\u0641\u06D2 \u067E\u0627\u0633\u062A\u0627 \u0627\u0648\u0631 \u0645\u0648\u06A9 \u0679\u06CC\u0644 \u06A9\u0648\u0645\u0628\u0648",
    area: "Cantt",
    category: "Cafe & Platters",
    basePricePerPerson: 1850,
    discountType: "percent",
    discountValue: 15,
    minSpend: 6e3,
    maxDiscount: 1400,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-14",
    exclusions: "Excludes artisan dessert bar",
    exclusionsUr: "\u0688\u06CC\u0632\u0631\u0679 \u0628\u0627\u0631 \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 16,
    redemptionLimit: 60,
    description: "Alfredo, pesto vegetarian pasta, grilled paninis, and fresh seasonal mocktails.",
    descriptionUr: "\u0627\u0644\u0641\u0631\u06CC\u0688\u0648\u060C \u0648\u06CC\u062C \u067E\u06CC\u0633\u0679\u0648 \u067E\u0627\u0633\u062A\u0627\u060C \u067E\u06CC\u0646\u06CC\u0646\u06CC \u0627\u0648\u0631 \u062A\u0627\u0632\u06C1 \u0645\u0648\u06A9 \u0679\u06CC\u0644\u0632\u06D4"
  },
  // --- EDGE CASE: EXPIRED OFFERS ---
  {
    id: "off-12",
    merchantId: "m-01",
    merchantName: "University Town Grill",
    merchantNameUr: "\u06CC\u0648\u0646\u06CC\u0648\u0631\u0633\u0679\u06CC \u0679\u0627\u0624\u0646 \u06AF\u0631\u0644",
    name: "Mid-December Winter BBQ Saver",
    nameUr: "\u0648\u0633\u0637 \u062F\u0633\u0645\u0628\u0631 \u0648\u0646\u0679\u0631 \u0628\u0627\u0631\u0628\u06CC \u06A9\u06CC\u0648 \u0633\u06CC\u0648\u0631",
    area: "University Town",
    category: "BBQ",
    basePricePerPerson: 1400,
    discountType: "percent",
    discountValue: 30,
    minSpend: 5e3,
    maxDiscount: 2200,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2026-12-18",
    exclusions: "No special exclusions",
    exclusionsUr: "\u06A9\u0648\u0626\u06CC \u062E\u0627\u0635 \u0627\u0633\u062A\u062B\u0646\u0627 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 44,
    redemptionLimit: 100,
    description: "Seasonal BBQ promo with veg tikka option that ended on Dec 18, 2026.",
    descriptionUr: "\u0645\u0648\u0633\u0645\u06CC \u0628\u0627\u0631\u0628\u06CC \u06A9\u06CC\u0648 \u0622\u0641\u0631 \u062C\u0648 18 \u062F\u0633\u0645\u0628\u0631 2026 \u06A9\u0648 \u062E\u062A\u0645 \u06C1\u0648 \u0686\u06A9\u06CC \u06C1\u06D2\u06D4"
  },
  {
    id: "off-13",
    merchantId: "m-02",
    merchantName: "Crescent Oven",
    merchantNameUr: "\u06A9\u0631\u06CC\u0633\u0646\u0679 \u0627\u0648\u0648\u0646",
    name: "Early Winter Pizza Flash Offer",
    nameUr: "\u0627\u0628\u062A\u062F\u0627\u0626\u06CC \u0648\u0646\u0679\u0631 \u067E\u06CC\u0632\u0627 \u0641\u0644\u06CC\u0634 \u0622\u0641\u0631",
    area: "University Town",
    category: "Pizza",
    basePricePerPerson: 1350,
    discountType: "fixed",
    discountValue: 1800,
    minSpend: 4500,
    maxDiscount: 1800,
    validDays: ["Saturday", "Sunday"],
    expiry: "2026-12-15",
    exclusions: "Dine-in only",
    exclusionsUr: "\u0635\u0631\u0641 \u0688\u0627\u0626\u0646 \u0627\u0646 \u06A9\u06D2 \u0644\u06CC\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 38,
    redemptionLimit: 60,
    description: "Limited-time pizza flash discount that expired before today.",
    descriptionUr: "\u0645\u062D\u062F\u0648\u062F \u0645\u062F\u062A \u067E\u06CC\u0632\u0627 \u0688\u0633\u06A9\u0627\u0624\u0646\u0679 \u062C\u0648 \u0622\u062C \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u062E\u062A\u0645 \u06C1\u0648 \u06AF\u06CC\u0627\u06D4"
  },
  {
    id: "off-14",
    merchantId: "m-05",
    merchantName: "Saddar Spice House",
    merchantNameUr: "\u0635\u062F\u0631 \u0627\u0633\u067E\u0627\u0626\u0633 \u06C1\u0627\u0624\u0633",
    name: "Autumn Karahi Cashback Voucher",
    nameUr: "\u062E\u0632\u0627\u06BA \u06A9\u0691\u0627\u06C1\u06CC \u06A9\u06CC\u0634 \u0628\u06CC\u06A9 \u0648\u0627\u0624\u0686\u0631",
    area: "Saddar",
    category: "Karahi & Desi",
    basePricePerPerson: 1250,
    discountType: "fixed",
    discountValue: 1500,
    minSpend: 4e3,
    maxDiscount: 1500,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2026-12-01",
    exclusions: "Not combinable with bank cards",
    exclusionsUr: "\u0628\u06CC\u0646\u06A9 \u06A9\u0627\u0631\u0688 \u06A9\u06D2 \u0633\u0627\u062A\u06BE \u0642\u0627\u0628\u0644 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 19,
    redemptionLimit: 50,
    description: "Older autumn coupon expired on Dec 1, 2026.",
    descriptionUr: "\u067E\u0631\u0627\u0646\u0627 \u062E\u0632\u0627\u06BA \u06A9\u0648\u067E\u0646 \u062C\u0648 \u06CC\u06A9\u0645 \u062F\u0633\u0645\u0628\u0631 2026 \u06A9\u0648 \u062E\u062A\u0645 \u06C1\u0648 \u0686\u06A9\u0627 \u06C1\u06D2\u06D4"
  },
  {
    id: "off-15",
    merchantId: "m-11",
    merchantName: "Cantt Courtyard Cafe",
    merchantNameUr: "\u06A9\u06CC\u0646\u0679 \u06A9\u0648\u0631\u0679 \u06CC\u0627\u0631\u0688 \u06A9\u06CC\u0641\u06D2",
    name: "November Anniversary Platter",
    nameUr: "\u0646\u0648\u0645\u0628\u0631 \u0633\u0627\u0644\u06AF\u0631\u06C1 \u067E\u0644\u06CC\u0679\u0631",
    area: "Cantt",
    category: "Cafe & Platters",
    basePricePerPerson: 1500,
    discountType: "group",
    discountValue: 35,
    minSpend: 5e3,
    maxDiscount: 2500,
    minGroupSize: 4,
    validDays: ["Saturday"],
    expiry: "2026-11-30",
    exclusions: "Dine-in only",
    exclusionsUr: "\u0635\u0631\u0641 \u0688\u0627\u0626\u0646 \u0627\u0646 \u06A9\u06D2 \u0644\u06CC\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 25,
    redemptionLimit: 40,
    description: "Past anniversary promotion that expired Nov 30, 2026.",
    descriptionUr: "\u0633\u0627\u0644\u06AF\u0631\u06C1 \u067E\u0631\u0648\u0645\u0648\u0634\u0646 \u062C\u0648 30 \u0646\u0648\u0645\u0628\u0631 2026 \u06A9\u0648 \u062E\u062A\u0645 \u06C1\u0648 \u0686\u06A9\u06CC \u06C1\u06D2\u06D4"
  },
  // --- EDGE CASE: WRONG WEEKDAY ---
  {
    id: "off-16",
    merchantId: "m-03",
    merchantName: "Hayatabad Bite Lab",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0628\u0627\u0626\u0679 \u0644\u06CC\u0628",
    name: "Monday\u2013Wednesday Smash BOGO",
    nameUr: "\u067E\u06CC\u0631 \u062A\u0627 \u0628\u062F\u06BE \u0633\u0645\u06CC\u0634 \u0628\u0627\u0626\u06CC \u0648\u0646 \u06AF\u06CC\u0679 \u0648\u0646",
    area: "Hayatabad",
    category: "Fast food",
    basePricePerPerson: 1200,
    discountType: "BOGO",
    discountValue: 100,
    minSpend: 3500,
    maxDiscount: 2400,
    validDays: ["Monday", "Tuesday", "Wednesday"],
    expiry: "2027-02-15",
    exclusions: "Not valid on weekends",
    exclusionsUr: "\u0648\u06CC\u06A9 \u0627\u06CC\u0646\u0688 \u067E\u0631 \u0644\u0627\u06AF\u0648 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 11,
    redemptionLimit: 100,
    description: "Great mid-week BOGO deal, but NOT valid on Saturday.",
    descriptionUr: "\u0628\u06C1\u062A\u0631\u06CC\u0646 \u0645\u0688 \u0648\u06CC\u06A9 \u0688\u06CC\u0644 \u0644\u06CC\u06A9\u0646 \u06C1\u0641\u062A\u06C1 \u06A9\u06D2 \u062F\u0646 \u0644\u0627\u06AF\u0648 \u0646\u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-17",
    merchantId: "m-07",
    merchantName: "Town Slice Co.",
    merchantNameUr: "\u0679\u0627\u0624\u0646 \u0633\u0644\u0627\u0626\u0633 \u06A9\u0645\u067E\u0646\u06CC",
    name: "Tuesday Pizza Club 30% Off",
    nameUr: "\u0645\u0646\u06AF\u0644 \u067E\u06CC\u0632\u0627 \u06A9\u0644\u0628 30 \u0641\u06CC\u0635\u062F \u0631\u0639\u0627\u06CC\u062A",
    area: "University Town",
    category: "Pizza",
    basePricePerPerson: 1300,
    discountType: "percent",
    discountValue: 30,
    minSpend: 4e3,
    maxDiscount: 2e3,
    validDays: ["Tuesday"],
    expiry: "2027-02-28",
    exclusions: "Valid Tuesdays only",
    exclusionsUr: "\u0635\u0631\u0641 \u0645\u0646\u06AF\u0644 \u06A9\u0648 \u0644\u0627\u06AF\u0648",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 30,
    redemptionLimit: 100,
    description: "Huge Tuesday discount, excluded for Saturday Friends Plan.",
    descriptionUr: "\u0645\u0646\u06AF\u0644 \u06A9\u06D2 \u0644\u06CC\u06D2 \u0628\u0691\u06CC \u0631\u0639\u0627\u06CC\u062A\u060C \u06C1\u0641\u062A\u06C1 \u06A9\u06D2 \u067E\u0644\u0627\u0646 \u06A9\u06D2 \u0644\u06CC\u06D2 \u0646\u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-18",
    merchantId: "m-04",
    merchantName: "Board Bazaar Dastarkhwan",
    merchantNameUr: "\u0628\u0648\u0631\u0688 \u0628\u0627\u0632\u0627\u0631 \u062F\u0633\u062A\u0631\u062E\u0648\u0627\u0646",
    name: "Weekday Lunch Student Combo",
    nameUr: "\u0648\u06CC\u06A9 \u0688\u06D2 \u0644\u0646\u0686 \u0627\u0633\u0679\u0648\u0688\u0646\u0679 \u06A9\u0648\u0645\u0628\u0648",
    area: "Board Bazaar",
    category: "Affordable",
    basePricePerPerson: 950,
    discountType: "fixed",
    discountValue: 1e3,
    minSpend: 3e3,
    maxDiscount: 1e3,
    validDays: ["Monday", "Tuesday", "Wednesday", "Thursday"],
    expiry: "2027-03-01",
    exclusions: "Lunch hours Mon\u2013Thu only",
    exclusionsUr: "\u0635\u0631\u0641 \u067E\u06CC\u0631 \u062A\u0627 \u062C\u0645\u0639\u0631\u0627\u062A \u062F\u0648\u067E\u06C1\u0631",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 22,
    redemptionLimit: 120,
    description: "Ultra-cheap weekday lunch promo, unavailable on Saturday.",
    descriptionUr: "\u0633\u0633\u062A\u0627 \u0648\u06CC\u06A9 \u0688\u06D2 \u0644\u0646\u0686 \u06A9\u0648\u0645\u0628\u0648\u060C \u06C1\u0641\u062A\u06C1 \u06A9\u0648 \u062F\u0633\u062A\u06CC\u0627\u0628 \u0646\u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-19",
    merchantId: "m-08",
    merchantName: "Saddar Green Kitchen",
    merchantNameUr: "\u0635\u062F\u0631 \u06AF\u0631\u06CC\u0646 \u06A9\u0686\u0646",
    name: "Friday Veggie Brunch Bundle",
    nameUr: "\u062C\u0645\u0639\u06C1 \u0648\u06CC\u062C\u06CC \u0628\u0631\u0646\u0686 \u0628\u0646\u0688\u0644",
    area: "Saddar",
    category: "Vegetarian",
    basePricePerPerson: 1100,
    discountType: "percent",
    discountValue: 28,
    minSpend: 3500,
    maxDiscount: 1600,
    validDays: ["Friday"],
    expiry: "2027-01-31",
    exclusions: "Valid Fridays 12\u20134 PM only",
    exclusionsUr: "\u0635\u0631\u0641 \u062C\u0645\u0639\u06C1 \u062F\u0648\u067E\u06C1\u0631 12 \u062A\u0627 4 \u0628\u062C\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 8,
    redemptionLimit: 40,
    description: "Vegetarian brunch special available only on Fridays.",
    descriptionUr: "\u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0628\u0631\u0646\u0686 \u0635\u0631\u0641 \u062C\u0645\u0639\u06C1 \u06A9\u0648 \u062F\u0633\u062A\u06CC\u0627\u0628 \u06C1\u06D2\u06D4"
  },
  // --- EDGE CASE: MINIMUM SPEND NOT MET ---
  {
    id: "off-20",
    merchantId: "m-06",
    merchantName: "Cantt Charcoal & Greens",
    merchantNameUr: "\u06A9\u06CC\u0646\u0679 \u0686\u0627\u0631\u06A9\u0648\u0644 \u0627\u06CC\u0646\u0688 \u06AF\u0631\u06CC\u0646\u0632",
    name: "Corporate Mega Banquet 30% Off",
    nameUr: "\u06A9\u0627\u0631\u067E\u0648\u0631\u06CC\u0679 \u0645\u06CC\u06AF\u0627 \u0628\u06CC\u0646\u06A9\u0648\u0626\u0679 30 \u0641\u06CC\u0635\u062F \u0631\u0639\u0627\u06CC\u062A",
    area: "Cantt",
    category: "BBQ",
    basePricePerPerson: 1800,
    discountType: "group",
    discountValue: 30,
    minSpend: 15e3,
    maxDiscount: 5e3,
    minGroupSize: 4,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-02-10",
    exclusions: "Minimum spend Rs 15,000 required",
    exclusionsUr: "\u06A9\u0645 \u0627\u0632 \u06A9\u0645 \u062E\u0631\u0686 15,000 \u0631\u0648\u067E\u06D2 \u0644\u0627\u0632\u0645 \u06C1\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 4,
    redemptionLimit: 30,
    description: "Large banquet discount requiring Rs 15,000 minimum spend before discount.",
    descriptionUr: "\u0628\u0691\u06D2 \u0628\u06CC\u0646\u06A9\u0648\u0626\u0679 \u067E\u0631 \u0631\u0639\u0627\u06CC\u062A \u062C\u0633 \u06A9\u06D2 \u0644\u06CC\u06D2 \u06A9\u0645 \u0627\u0632 \u06A9\u0645 15,000 \u0631\u0648\u067E\u06D2 \u06A9\u0627 \u0622\u0631\u0688\u0631 \u0636\u0631\u0648\u0631\u06CC \u06C1\u06D2\u06D4"
  },
  {
    id: "off-21",
    merchantId: "m-11",
    merchantName: "Cantt Courtyard Cafe",
    merchantNameUr: "\u06A9\u06CC\u0646\u0679 \u06A9\u0648\u0631\u0679 \u06CC\u0627\u0631\u0688 \u06A9\u06CC\u0641\u06D2",
    name: "Grand Celebration Table Rs 3,000 Off",
    nameUr: "\u06AF\u0631\u06CC\u0646\u0688 \u0633\u06CC\u0644\u06CC\u0628\u0631\u06CC\u0634\u0646 \u0679\u06CC\u0628\u0644 3,000 \u0631\u0648\u067E\u06D2 \u0631\u0639\u0627\u06CC\u062A",
    area: "Cantt",
    category: "Cafe & Platters",
    basePricePerPerson: 1650,
    discountType: "fixed",
    discountValue: 3e3,
    minSpend: 12e3,
    maxDiscount: 3e3,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-28",
    exclusions: "Minimum spend Rs 12,000 pre-discount",
    exclusionsUr: "\u0631\u0639\u0627\u06CC\u062A \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u06A9\u0645 \u0627\u0632 \u06A9\u0645 12,000 \u0631\u0648\u067E\u06D2 \u062E\u0631\u0686",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 7,
    redemptionLimit: 25,
    description: "Fixed Rs 3,000 off reserved for large group tabs of Rs 12,000+.",
    descriptionUr: "12,000 \u0631\u0648\u067E\u06D2 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 \u06A9\u06D2 \u0628\u0644 \u067E\u0631 3,000 \u0631\u0648\u067E\u06D2 \u06A9\u06CC \u0641\u06A9\u0633\u0688 \u0631\u0639\u0627\u06CC\u062A\u06D4"
  },
  {
    id: "off-22",
    merchantId: "m-05",
    merchantName: "Saddar Spice House",
    merchantNameUr: "\u0635\u062F\u0631 \u0627\u0633\u067E\u0627\u0626\u0633 \u06C1\u0627\u0624\u0633",
    name: "Royal Dastarkhwan Free Dessert Tray",
    nameUr: "\u0631\u0627\u0626\u0644 \u062F\u0633\u062A\u0631\u062E\u0648\u0627\u0646 \u0645\u0641\u062A \u0645\u06CC\u0679\u06BE\u0627 \u0679\u0631\u06D2",
    area: "Saddar",
    category: "Karahi & Desi",
    basePricePerPerson: 1500,
    discountType: "free_item",
    discountValue: 2200,
    minSpend: 11e3,
    maxDiscount: 2200,
    freeItemLabel: "Free Kheer & Gulab Jamun banquet tray",
    freeItemLabelUr: "\u0645\u0641\u062A \u06A9\u06BE\u06CC\u0631 \u0627\u0648\u0631 \u06AF\u0644\u0627\u0628 \u062C\u0627\u0645\u0646 \u0679\u0631\u06D2",
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-02-05",
    exclusions: "Minimum order Rs 11,000",
    exclusionsUr: "\u06A9\u0645 \u0627\u0632 \u06A9\u0645 \u0622\u0631\u0688\u0631 11,000 \u0631\u0648\u067E\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 6,
    redemptionLimit: 30,
    description: "Banquet dessert tray unlocked only on bills over Rs 11,000.",
    descriptionUr: "11,000 \u0631\u0648\u067E\u06D2 \u0633\u06D2 \u0632\u0627\u0626\u062F \u0628\u0644 \u067E\u0631 \u0645\u0641\u062A \u0645\u06CC\u0679\u06BE\u0627 \u0679\u0631\u06D2\u06D4"
  },
  // --- EDGE CASE: EXCLUDED PRODUCT ---
  {
    id: "off-23",
    merchantId: "m-01",
    merchantName: "University Town Grill",
    merchantNameUr: "\u06CC\u0648\u0646\u06CC\u0648\u0631\u0633\u0679\u06CC \u0679\u0627\u0624\u0646 \u06AF\u0631\u0644",
    name: "Solo Skewers Deal (Excludes Group Platters)",
    nameUr: "\u0633\u0648\u0644\u0648 \u0633\u06CC\u062E \u0688\u06CC\u0644 (\u06AF\u0631\u0648\u067E \u067E\u0644\u06CC\u0679\u0631 \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA)",
    area: "University Town",
    category: "BBQ",
    basePricePerPerson: 1150,
    discountType: "fixed",
    discountValue: 1400,
    minSpend: 3500,
    maxDiscount: 1400,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-22",
    exclusions: "Excluded product: Group combo platters & veg paneer dishes ineligible",
    exclusionsUr: "\u0645\u0633\u062A\u062B\u0646\u06CC\u0670 \u067E\u0631\u0648\u0688\u06A9\u0679: \u06AF\u0631\u0648\u067E \u067E\u0644\u06CC\u0679\u0631\u0632 \u0627\u0648\u0631 \u0633\u0628\u0632\u06CC \u067E\u0646\u06CC\u0631 \u0688\u0634\u0632 \u067E\u0631 \u0644\u0627\u06AF\u0648 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: true,
    vegetarianOption: true,
    redemptionsUsed: 10,
    redemptionLimit: 50,
    description: "Excludes the exact group platter items required by this group order.",
    descriptionUr: "\u06CC\u06C1 \u0622\u0641\u0631 \u06AF\u0631\u0648\u067E \u067E\u0644\u06CC\u0679\u0631\u0632 \u06A9\u0648 \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA \u06A9\u0631\u062A\u06CC \u062C\u0648 \u0627\u0633 \u0622\u0631\u0688\u0631 \u06A9\u06D2 \u0644\u06CC\u06D2 \u0636\u0631\u0648\u0631\u06CC \u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-24",
    merchantId: "m-09",
    merchantName: "Hayatabad Street Bites",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0627\u0633\u0679\u0631\u06CC\u0679 \u0628\u0627\u0626\u0679\u0633",
    name: "Drinks & Fries Only Promo",
    nameUr: "\u0635\u0631\u0641 \u0688\u0631\u0646\u06A9\u0633 \u0627\u0648\u0631 \u0641\u0631\u0627\u0626\u0632 \u067E\u0631\u0648\u0645\u0648",
    area: "Hayatabad",
    category: "Fast food",
    basePricePerPerson: 950,
    discountType: "percent",
    discountValue: 25,
    minSpend: 2500,
    maxDiscount: 1200,
    validDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    expiry: "2027-02-20",
    exclusions: "Excluded product: Burgers, wraps & main meals excluded from discount",
    exclusionsUr: "\u0645\u0633\u062A\u062B\u0646\u06CC\u0670 \u067E\u0631\u0648\u0688\u06A9\u0679: \u0628\u0631\u06AF\u0631\u060C \u0631\u06CC\u067E\u0633 \u0627\u0648\u0631 \u0645\u0631\u06A9\u0632\u06CC \u06A9\u06BE\u0627\u0646\u06D2 \u0631\u0639\u0627\u06CC\u062A \u0645\u06CC\u06BA \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: true,
    vegetarianOption: true,
    redemptionsUsed: 19,
    redemptionLimit: 100,
    description: "Main meal items requested by the group are excluded under promo fine print.",
    descriptionUr: "\u0634\u0631\u0627\u0626\u0637 \u06A9\u06D2 \u062A\u062D\u062A \u06AF\u0631\u0648\u067E \u06A9\u06D2 \u0645\u0631\u06A9\u0632\u06CC \u06A9\u06BE\u0627\u0646\u06D2 \u0627\u0633 \u0631\u0639\u0627\u06CC\u062A \u0633\u06D2 \u062E\u0627\u0631\u062C \u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-25",
    merchantId: "m-02",
    merchantName: "Crescent Oven",
    merchantNameUr: "\u06A9\u0631\u06CC\u0633\u0646\u0679 \u0627\u0648\u0648\u0646",
    name: "Dessert Bar Voucher (Pizzas Excluded)",
    nameUr: "\u0688\u06CC\u0632\u0631\u0679 \u0628\u0627\u0631 \u0648\u0627\u0624\u0686\u0631 (\u067E\u06CC\u0632\u0627 \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA)",
    area: "University Town",
    category: "Pizza",
    basePricePerPerson: 1100,
    discountType: "free_item",
    discountValue: 1300,
    minSpend: 3e3,
    maxDiscount: 1300,
    freeItemLabel: "Free brownie skillet",
    freeItemLabelUr: "\u0645\u0641\u062A \u0628\u0631\u0627\u0624\u0646\u06CC \u0627\u0633\u06A9\u06CC\u0644\u0679",
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-02-14",
    exclusions: "Excluded product: All wood-fired pizzas & savory combos excluded",
    exclusionsUr: "\u0645\u0633\u062A\u062B\u0646\u06CC\u0670 \u067E\u0631\u0648\u0688\u06A9\u0679: \u062A\u0645\u0627\u0645 \u067E\u06CC\u0632\u0627 \u0627\u0648\u0631 \u06A9\u0648\u0645\u0628\u0648\u0632 \u0634\u0627\u0645\u0644 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: true,
    vegetarianOption: true,
    redemptionsUsed: 13,
    redemptionLimit: 60,
    description: "Only valid on bakery items; savory dinner pizzas are excluded.",
    descriptionUr: "\u0635\u0631\u0641 \u0628\u06CC\u06A9\u0631\u06CC \u0622\u0626\u0679\u0645\u0632 \u06A9\u06D2 \u0644\u06CC\u06D2\u060C \u0688\u0646\u0631 \u067E\u06CC\u0632\u0627 \u0645\u0633\u062A\u062B\u0646\u06CC\u0670 \u06C1\u06CC\u06BA\u06D4"
  },
  // --- EDGE CASE: NO VEGETARIAN OPTION (FAILS SARA'S MANDATORY RULE) ---
  {
    id: "off-26",
    merchantId: "m-12",
    merchantName: "Khyber Gate Roast",
    merchantNameUr: "\u062E\u06CC\u0628\u0631 \u06AF\u06CC\u0679 \u0631\u0648\u0633\u0679",
    name: "Meat Lovers Chapli & Tikka Tower",
    nameUr: "\u0645\u06CC\u0679 \u0644\u0648\u0631\u0632 \u0686\u067E\u0644\u06CC \u0627\u0648\u0631 \u062A\u06A9\u06C1 \u0679\u0627\u0648\u0631",
    area: "Saddar",
    category: "BBQ",
    basePricePerPerson: 1050,
    discountType: "group",
    discountValue: 30,
    minSpend: 4e3,
    maxDiscount: 2200,
    minGroupSize: 4,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-02-28",
    exclusions: "All-meat platter only; no vegetarian substitution",
    exclusionsUr: "\u0635\u0631\u0641 \u06AF\u0648\u0634\u062A \u06A9\u0627 \u067E\u0644\u06CC\u0679\u0631\u060C \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0645\u062A\u0628\u0627\u062F\u0644 \u062F\u0633\u062A\u06CC\u0627\u0628 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: false,
    redemptionsUsed: 24,
    redemptionLimit: 80,
    description: "Huge 30% discount on meat skewers, but zero vegetarian options available for Sara.",
    descriptionUr: "\u06AF\u0648\u0634\u062A \u06A9\u06CC \u0633\u06CC\u062E\u0648\u06BA \u067E\u0631 30% \u0631\u0639\u0627\u06CC\u062A \u0644\u06CC\u06A9\u0646 \u0633\u0627\u0631\u06C1 \u06A9\u06D2 \u0644\u06CC\u06D2 \u06A9\u0648\u0626\u06CC \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0622\u067E\u0634\u0646 \u0646\u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-27",
    merchantId: "m-12",
    merchantName: "Khyber Gate Roast",
    merchantNameUr: "\u062E\u06CC\u0628\u0631 \u06AF\u06CC\u0679 \u0631\u0648\u0633\u0679",
    name: "Saddar Chops & Seekh BOGO",
    nameUr: "\u0635\u062F\u0631 \u0686\u0627\u067E\u0633 \u0627\u0648\u0631 \u0633\u06CC\u062E \u0628\u0627\u0626\u06CC \u0648\u0646 \u06AF\u06CC\u0679 \u0648\u0646",
    area: "Saddar",
    category: "BBQ",
    basePricePerPerson: 1200,
    discountType: "BOGO",
    discountValue: 100,
    minSpend: 4e3,
    maxDiscount: 2400,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-25",
    exclusions: "No vegetarian dishes served",
    exclusionsUr: "\u06A9\u0648\u0626\u06CC \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0688\u0634 \u062F\u0633\u062A\u06CC\u0627\u0628 \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: false,
    redemptionsUsed: 15,
    redemptionLimit: 50,
    description: "All-meat grill BOGO \u2014 automatically rejected by Sara\u2019s mandatory vegetarian rule.",
    descriptionUr: "\u06AF\u0648\u0634\u062A \u06A9\u0627 \u0628\u0627\u0626\u06CC \u0648\u0646 \u06AF\u06CC\u0679 \u0648\u0646 \u2014 \u0633\u0627\u0631\u06C1 \u06A9\u06D2 \u0644\u0627\u0632\u0645\u06CC \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0627\u0635\u0648\u0644 \u06A9\u06D2 \u062A\u062D\u062A \u0645\u0633\u062A\u0631\u062F\u06D4"
  },
  {
    id: "off-28",
    merchantId: "m-09",
    merchantName: "Hayatabad Street Bites",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0627\u0633\u0679\u0631\u06CC\u0679 \u0628\u0627\u0626\u0679\u0633",
    name: "Double Beef Smash Bucket",
    nameUr: "\u0688\u0628\u0644 \u0628\u06CC\u0641 \u0633\u0645\u06CC\u0634 \u0628\u06A9\u0679",
    area: "Hayatabad",
    category: "Fast food",
    basePricePerPerson: 980,
    discountType: "fixed",
    discountValue: 1200,
    minSpend: 3500,
    maxDiscount: 1200,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-02-02",
    exclusions: "Beef burgers only; no veg patty swap",
    exclusionsUr: "\u0635\u0631\u0641 \u0628\u06CC\u0641 \u0628\u0631\u06AF\u0631\u060C \u0648\u06CC\u062C \u067E\u06CC\u0679\u06CC \u0646\u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: false,
    redemptionsUsed: 21,
    redemptionLimit: 90,
    description: "Cheap beef burger bucket with no vegetarian alternative.",
    descriptionUr: "\u0633\u0633\u062A\u06CC \u0628\u06CC\u0641 \u0628\u0631\u06AF\u0631 \u0628\u06A9\u0679\u060C \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0622\u067E\u0634\u0646 \u06A9\u06D2 \u0628\u063A\u06CC\u0631\u06D4"
  },
  // --- EDGE CASE: REDEMPTION LIMIT REACHED ---
  {
    id: "off-29",
    merchantId: "m-03",
    merchantName: "Hayatabad Bite Lab",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0628\u0627\u0626\u0679 \u0644\u06CC\u0628",
    name: "Viral 40% Off Launch Special",
    nameUr: "\u0648\u0627\u0626\u0631\u0644 40 \u0641\u06CC\u0635\u062F \u0644\u0627\u0646\u0686 \u0627\u0633\u067E\u06CC\u0634\u0644",
    area: "Hayatabad",
    category: "Fast food",
    basePricePerPerson: 1100,
    discountType: "percent",
    discountValue: 40,
    minSpend: 3500,
    maxDiscount: 2400,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-01-31",
    exclusions: "Limited to first 50 groups only",
    exclusionsUr: "\u0635\u0631\u0641 \u067E\u06C1\u0644\u06D2 50 \u06AF\u0631\u0648\u067E\u0633 \u06A9\u06D2 \u0644\u06CC\u06D2 \u0645\u062D\u062F\u0648\u062F",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 50,
    redemptionLimit: 50,
    description: "Sold out promotional quota \u2014 50 of 50 group redemptions already used.",
    descriptionUr: "\u067E\u0631\u0648\u0645\u0648\u0634\u0646\u0644 \u06A9\u0648\u0679\u06C1 \u062E\u062A\u0645: 50 \u0645\u06CC\u06BA \u0633\u06D2 50 \u0648\u0627\u0624\u0686\u0631 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u06C1\u0648 \u0686\u06A9\u06D2 \u06C1\u06CC\u06BA\u06D4"
  },
  {
    id: "off-30",
    merchantId: "m-07",
    merchantName: "Town Slice Co.",
    merchantNameUr: "\u0679\u0627\u0624\u0646 \u0633\u0644\u0627\u0626\u0633 \u06A9\u0645\u067E\u0646\u06CC",
    name: "Student BOGO Weekend Quota Deal",
    nameUr: "\u0627\u0633\u0679\u0648\u0688\u0646\u0679 \u0628\u0627\u0626\u06CC \u0648\u0646 \u06AF\u06CC\u0679 \u0648\u0646 \u0648\u06CC\u06A9 \u0627\u06CC\u0646\u0688 \u06A9\u0648\u0679\u06C1 \u0688\u06CC\u0644",
    area: "University Town",
    category: "Pizza",
    basePricePerPerson: 1200,
    discountType: "BOGO",
    discountValue: 100,
    minSpend: 3500,
    maxDiscount: 2400,
    validDays: ["Saturday", "Sunday"],
    expiry: "2027-02-01",
    exclusions: "Maximum 100 redemptions reached",
    exclusionsUr: "\u0632\u06CC\u0627\u062F\u06C1 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 100 \u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u06A9\u06CC \u062D\u062F \u067E\u0648\u0631\u06CC \u06C1\u0648 \u06AF\u0626\u06CC",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 100,
    redemptionLimit: 100,
    description: "Redemption cap hit (100/100 claimed); cannot be issued again.",
    descriptionUr: "\u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u06A9\u06CC \u062D\u062F \u067E\u0648\u0631\u06CC (100/100)\u060C \u062F\u0648\u0628\u0627\u0631\u06C1 \u062C\u0627\u0631\u06CC \u0646\u06C1\u06CC\u06BA \u06A9\u06CC\u0627 \u062C\u0627 \u0633\u06A9\u062A\u0627\u06D4"
  },
  // --- ACTIVITY OFFERS (SATURDAY DINNER + ACTIVITY SUPPORT) ---
  {
    id: "off-31",
    merchantId: "m-13",
    merchantName: "Hayatabad Strike Zone Bowling",
    merchantNameUr: "\u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F \u0627\u0633\u0679\u0631\u0627\u0626\u06CC\u06A9 \u0632\u0648\u0646 \u0628\u0627\u0624\u0644\u0646\u06AF",
    name: "Squad Bowling Lane + Veg Nachos & Drinks",
    nameUr: "\u0627\u0633\u06A9\u0648\u0627\u0688 \u0628\u0627\u0624\u0644\u0646\u06AF \u0644\u06CC\u0646 + \u0648\u06CC\u062C \u0646\u0627\u0686\u0648\u0632 \u0627\u0648\u0631 \u0688\u0631\u0646\u06A9\u0633",
    area: "Hayatabad",
    category: "Activity",
    basePricePerPerson: 960,
    discountType: "group",
    discountValue: 18,
    minSpend: 3500,
    maxDiscount: 1100,
    minGroupSize: 4,
    validDays: ["Friday", "Saturday", "Sunday"],
    expiry: "2027-02-15",
    exclusions: "Includes 1 hour bowling & arcade tokens; shoe rental included",
    exclusionsUr: "\u0627\u06CC\u06A9 \u06AF\u06BE\u0646\u0679\u06C1 \u0628\u0627\u0624\u0644\u0646\u06AF \u0627\u0648\u0631 \u0622\u0631\u06A9\u06CC\u0688 \u0679\u0648\u06A9\u0646 \u0634\u0627\u0645\u0644 \u06C1\u06CC\u06BA",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 11,
    redemptionLimit: 70,
    description: "Saturday evening group bowling session with complimentary arcade tokens and vegetarian nacho tray.",
    descriptionUr: "\u06C1\u0641\u062A\u06C1 \u0634\u0627\u0645 \u06AF\u0631\u0648\u067E \u0628\u0627\u0624\u0644\u0646\u06AF \u0633\u06CC\u0634\u0646 \u0627\u0648\u0631 \u0648\u06CC\u062C \u0646\u0627\u0686\u0648\u0632 \u0679\u0631\u06D2\u06D4"
  },
  {
    id: "off-32",
    merchantId: "m-14",
    merchantName: "Cantt Quest Escape Lounge",
    merchantNameUr: "\u06A9\u06CC\u0646\u0679 \u06A9\u0648\u06CC\u0633\u0679 \u0627\u0633\u06A9\u06CC\u067E \u0644\u0627\u0624\u0646\u062C",
    name: "Group Escape Room & Board Game Pass",
    nameUr: "\u06AF\u0631\u0648\u067E \u0627\u0633\u06A9\u06CC\u067E \u0631\u0648\u0645 \u0627\u0648\u0631 \u0628\u0648\u0631\u0688 \u06AF\u06CC\u0645 \u067E\u0627\u0633",
    area: "Cantt",
    category: "Activity",
    basePricePerPerson: 1150,
    discountType: "fixed",
    discountValue: 950,
    minSpend: 4500,
    maxDiscount: 950,
    validDays: ["Thursday", "Friday", "Saturday", "Sunday"],
    expiry: "2027-01-31",
    exclusions: "Advance mock slot confirmation required",
    exclusionsUr: "\u067E\u06C1\u0644\u06D2 \u0633\u06D2 \u0641\u0631\u0636\u06CC \u0679\u0627\u0626\u0645 \u0633\u0644\u0627\u0679 \u06A9\u06CC \u062A\u0635\u062F\u06CC\u0642 \u0636\u0631\u0648\u0631\u06CC \u06C1\u06D2",
    hasExcludedProduct: false,
    vegetarianOption: true,
    redemptionsUsed: 8,
    redemptionLimit: 40,
    description: "60-minute mystery escape challenge plus board-game lounge access and veg snack platters.",
    descriptionUr: "60 \u0645\u0646\u0679 \u06A9\u0627 \u0627\u0633\u06A9\u06CC\u067E \u0631\u0648\u0645 \u0686\u06CC\u0644\u0646\u062C\u060C \u0628\u0648\u0631\u0688 \u06AF\u06CC\u0645\u0632 \u0627\u0648\u0631 \u0648\u06CC\u062C \u0627\u0633\u0646\u06CC\u06A9\u0633\u06D4"
  }
];

// server/geminiAgent.ts
import { GoogleGenAI } from "@google/genai";

// src/agent/tools.ts
function formatPkr(amount) {
  return `Rs ${Math.round(amount).toLocaleString("en-PK")}`;
}
function get_group_profile(members, targetDay = DEMO_TARGET_DAY, referenceDate = DEMO_REFERENCE_DATE, groupName = "Saturday Friends Plan", groupNameUr = "\u06C1\u0641\u062A\u06C1 \u0641\u0631\u06CC\u0646\u0688\u0632 \u067E\u0644\u0627\u0646") {
  const safeMembers = members.length > 0 ? members : [];
  const totalBudget = safeMembers.reduce((sum, m) => sum + Number(m.budget || 0), 0);
  const sortedByBudget = [...safeMembers].sort((a, b) => a.budget - b.budget);
  const minMember = sortedByBudget[0];
  const maxMember = sortedByBudget[sortedByBudget.length - 1];
  const vegetarianMembers = safeMembers.filter((m) => m.vegetarianOnly).map((m) => m.name);
  return {
    groupName,
    groupNameUr,
    memberCount: safeMembers.length,
    totalBudget,
    minIndividualBudget: minMember ? minMember.budget : 0,
    minBudgetMemberName: minMember ? minMember.name : "N/A",
    maxIndividualBudget: maxMember ? maxMember.budget : 0,
    vegetarianRequired: vegetarianMembers.length > 0,
    vegetarianMembers,
    preferredAreas: Array.from(new Set(safeMembers.map((m) => m.preferredArea))),
    preferredCategories: Array.from(new Set(safeMembers.map((m) => m.preferredCategory))),
    targetDay,
    referenceDate,
    members: safeMembers
  };
}
function search_eligible_offers(offers, profile, expiredOfferIds = []) {
  const vegetarianBlocked = profile.vegetarianRequired ? offers.filter((o) => !o.vegetarianOption).length : 0;
  return {
    totalCatalogCount: offers.length,
    // Keep all offers moving to validate_offer so judges see explicit rejection reasons for EVERY offer
    candidateOffers: offers,
    quickFilteredOutVegetarian: vegetarianBlocked,
    explicitlyExpiredIds: expiredOfferIds,
    areasCovered: Array.from(new Set(offers.map((o) => o.area)))
  };
}
function computeDiscount(offer, groupSize, originalTotal) {
  let rawDiscount = 0;
  switch (offer.discountType) {
    case "percent":
    case "group":
      rawDiscount = Math.round(originalTotal * offer.discountValue / 100);
      break;
    case "fixed":
      rawDiscount = Math.round(offer.discountValue);
      break;
    case "BOGO": {
      const freeMeals = Math.floor(groupSize / 2);
      rawDiscount = freeMeals * offer.basePricePerPerson;
      break;
    }
    case "free_item":
      rawDiscount = Math.round(offer.discountValue);
      break;
    default:
      rawDiscount = 0;
  }
  const capped = Math.min(rawDiscount, offer.maxDiscount, originalTotal);
  return {
    rawDiscount,
    discountAmount: Math.max(0, Math.round(capped)),
    discountCapped: rawDiscount > offer.maxDiscount
  };
}
function validate_offer(offer, profile, expiredOfferIds = []) {
  const reasons = [];
  const originalTotal = offer.basePricePerPerson * profile.memberCount;
  const isForceExpired = expiredOfferIds.includes(offer.id);
  const isDateExpired = offer.expiry < profile.referenceDate;
  if (isForceExpired || isDateExpired) {
    reasons.push({
      code: "expired",
      detailEn: isForceExpired ? `Offer expired during live scenario change (removed from active deals).` : `Expired on ${offer.expiry} (before ${profile.referenceDate}).`,
      detailUr: isForceExpired ? "\u0644\u0627\u0626\u06CC\u0648 \u062A\u0628\u062F\u06CC\u0644\u06CC \u06A9\u06D2 \u062F\u0648\u0631\u0627\u0646 \u06CC\u06C1 \u0622\u0641\u0631 \u062E\u062A\u0645 (\u0627\u06CC\u06A9\u0633\u067E\u0627\u0626\u0631) \u06C1\u0648 \u06AF\u0626\u06CC \u06C1\u06D2\u06D4" : `\u06CC\u06C1 \u0622\u0641\u0631 ${offer.expiry} \u06A9\u0648 \u062E\u062A\u0645 \u06C1\u0648 \u0686\u06A9\u06CC \u06C1\u06D2\u06D4`
    });
  }
  if (!offer.validDays.includes(profile.targetDay)) {
    reasons.push({
      code: "wrong_weekday",
      detailEn: `Not valid on ${profile.targetDay}. Valid only: ${offer.validDays.join(", ")}.`,
      detailUr: `${profile.targetDay} \u06A9\u0648 \u0644\u0627\u06AF\u0648 \u0646\u06C1\u06CC\u06BA\u06D4 \u0635\u0631\u0641 ${offer.validDays.join("\u060C ")} \u06A9\u06D2 \u062F\u0646 \u062F\u0633\u062A\u06CC\u0627\u0628\u06D4`
    });
  }
  if (originalTotal < offer.minSpend) {
    const shortfall = offer.minSpend - originalTotal;
    reasons.push({
      code: "min_spend_not_met",
      detailEn: `Order total ${formatPkr(originalTotal)} is below minimum spend ${formatPkr(offer.minSpend)} (short by ${formatPkr(shortfall)}).`,
      detailUr: `\u06A9\u0644 \u0622\u0631\u0688\u0631 ${formatPkr(originalTotal)} \u06A9\u0645 \u0627\u0632 \u06A9\u0645 \u062E\u0631\u0686 ${formatPkr(offer.minSpend)} \u0633\u06D2 \u06A9\u0645 \u06C1\u06D2\u06D4`
    });
  }
  if (offer.minGroupSize && profile.memberCount < offer.minGroupSize) {
    reasons.push({
      code: "min_group_not_met",
      detailEn: `Requires at least ${offer.minGroupSize} members (group has ${profile.memberCount}).`,
      detailUr: `\u06A9\u0645 \u0627\u0632 \u06A9\u0645 ${offer.minGroupSize} \u0627\u0641\u0631\u0627\u062F \u062F\u0631\u06A9\u0627\u0631 \u06C1\u06CC\u06BA (\u06AF\u0631\u0648\u067E \u0645\u06CC\u06BA ${profile.memberCount} \u06C1\u06CC\u06BA)\u06D4`
    });
  }
  if (offer.hasExcludedProduct) {
    reasons.push({
      code: "excluded_product",
      detailEn: offer.exclusions,
      detailUr: offer.exclusionsUr
    });
  }
  if (profile.vegetarianRequired && !offer.vegetarianOption) {
    const names = profile.vegetarianMembers.join(", ");
    reasons.push({
      code: "no_vegetarian",
      detailEn: `No vegetarian option available \u2014 violates mandatory dietary rule for ${names}.`,
      detailUr: `\u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0622\u067E\u0634\u0646 \u0645\u0648\u062C\u0648\u062F \u0646\u06C1\u06CC\u06BA \u2014 ${names} \u06A9\u06D2 \u0644\u0627\u0632\u0645\u06CC \u0627\u0635\u0648\u0644 \u06A9\u06CC \u062E\u0644\u0627\u0641 \u0648\u0631\u0632\u06CC\u06D4`
    });
  }
  if (offer.redemptionsUsed >= offer.redemptionLimit) {
    reasons.push({
      code: "redemption_limit_reached",
      detailEn: `Redemption cap reached (${offer.redemptionsUsed}/${offer.redemptionLimit} claimed).`,
      detailUr: `\u0627\u0633\u062A\u0639\u0645\u0627\u0644 \u06A9\u06CC \u062D\u062F \u067E\u0648\u0631\u06CC \u06C1\u0648 \u06AF\u0626\u06CC (${offer.redemptionsUsed}/${offer.redemptionLimit})\u06D4`
    });
  }
  return {
    isRuleValid: reasons.length === 0,
    rejectionReasons: reasons
  };
}
function calculate_group_savings(offer, profile, expiredOfferIds = []) {
  const { isRuleValid, rejectionReasons: ruleRejections } = validate_offer(
    offer,
    profile,
    expiredOfferIds
  );
  const originalTotal = offer.basePricePerPerson * Math.max(1, profile.memberCount);
  const { rawDiscount, discountAmount, discountCapped } = computeDiscount(
    offer,
    profile.memberCount,
    originalTotal
  );
  const finalTotal = Math.max(0, originalTotal - discountAmount);
  const savingsPercent = originalTotal > 0 ? Math.round(discountAmount / originalTotal * 1e3) / 10 : 0;
  const perPersonCost = profile.memberCount > 0 ? Math.ceil(finalTotal / profile.memberCount) : finalTotal;
  const memberChecks = profile.members.map((member) => {
    const remaining = member.budget - perPersonCost;
    const withinBudget = perPersonCost <= member.budget;
    const vegetarianSatisfied = !member.vegetarianOnly || offer.vegetarianOption;
    const categoryMatch = member.preferredCategory === offer.category || member.preferredCategory === "Affordable" && perPersonCost <= 1e3 || member.preferredCategory === "Vegetarian" && offer.vegetarianOption;
    const areaMatch = member.preferredArea === offer.area;
    return {
      memberId: member.id,
      memberName: member.name,
      memberNameUr: member.nameUr,
      budget: member.budget,
      cost: perPersonCost,
      remaining,
      withinBudget,
      vegetarianRequired: member.vegetarianOnly,
      vegetarianSatisfied,
      categoryMatch,
      areaMatch
    };
  });
  const overBudgetMembers = memberChecks.filter((mc) => !mc.withinBudget);
  const allMembersWithinBudget = overBudgetMembers.length === 0;
  const dietaryViolations = memberChecks.filter((mc) => !mc.vegetarianSatisfied).map((mc) => mc.memberName);
  const preferenceMatches = memberChecks.reduce(
    (score, mc) => score + (mc.areaMatch ? 1 : 0) + (mc.categoryMatch ? 1 : 0),
    0
  );
  const combinedReasons = [...ruleRejections];
  if (!allMembersWithinBudget) {
    const detailsEn = overBudgetMembers.map((m) => `${m.memberName} (${formatPkr(m.budget)} budget vs ${formatPkr(perPersonCost)}/person)`).join(", ");
    const detailsUr = overBudgetMembers.map((m) => `${m.memberNameUr} (${formatPkr(m.budget)} \u0628\u062C\u0679 \u0628\u0645\u0642\u0627\u0628\u0644\u06C1 ${formatPkr(perPersonCost)} \u0641\u06CC \u0641\u0631\u062F)`).join("\u060C ");
    combinedReasons.push({
      code: "over_budget",
      detailEn: `Over individual budget for: ${detailsEn}. Never marked affordable when any member exceeds budget.`,
      detailUr: `\u0630\u0627\u062A\u06CC \u0628\u062C\u0679 \u0633\u06D2 \u062A\u062C\u0627\u0648\u0632: ${detailsUr}\u06D4 \u0627\u06AF\u0631 \u0627\u06CC\u06A9 \u0628\u06BE\u06CC \u0641\u0631\u062F \u06A9\u0627 \u0628\u062C\u0679 \u06A9\u0645 \u06C1\u0648 \u062A\u0648 \u0622\u0641\u0631 \u0633\u0633\u062A\u06CC \u0646\u06C1\u06CC\u06BA \u06A9\u06C1\u0644\u0627\u062A\u06CC\u06D4`
    });
  }
  return {
    offer,
    originalTotal,
    rawDiscount,
    discountAmount,
    discountCapped,
    finalTotal,
    savingsPercent,
    perPersonCost,
    memberChecks,
    allMembersWithinBudget,
    overBudgetMembers,
    dietaryViolations,
    preferenceMatches,
    validationStatus: combinedReasons.length === 0 ? "eligible" : "rejected",
    rejectionReasons: combinedReasons,
    isRuleValid
  };
}
function compare_group_options(evaluatedOffers) {
  const eligible = evaluatedOffers.filter((item) => item.validationStatus === "eligible").sort((a, b) => {
    if (b.discountAmount !== a.discountAmount) {
      return b.discountAmount - a.discountAmount;
    }
    if (b.preferenceMatches !== a.preferenceMatches) {
      return b.preferenceMatches - a.preferenceMatches;
    }
    return a.perPersonCost - b.perPersonCost;
  });
  const rejected = evaluatedOffers.filter((item) => item.validationStatus === "rejected");
  const topTwo = eligible.slice(0, 2);
  return {
    eligible,
    rejected,
    topTwo,
    recommended: topTwo[0] ?? null,
    runnerUp: topTwo[1] ?? null
  };
}
function explain_decision(profile, recommended, runnerUp, rejected) {
  if (!recommended) {
    return {
      headlineEn: "No eligible offer fits every member\u2019s budget and rules",
      headlineUr: "\u06A9\u0648\u0626\u06CC \u0628\u06BE\u06CC \u0622\u0641\u0631 \u062A\u0645\u0627\u0645 \u0627\u0641\u0631\u0627\u062F \u06A9\u06D2 \u0628\u062C\u0679 \u0627\u0648\u0631 \u0627\u0635\u0648\u0644\u0648\u06BA \u067E\u0631 \u067E\u0648\u0631\u06CC \u0646\u06C1\u06CC\u06BA \u0627\u062A\u0631\u062A\u06CC",
      whyRecommendedEn: [
        `Lowest individual budget is ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName}).`,
        profile.vegetarianRequired ? `Mandatory vegetarian rule active for ${profile.vegetarianMembers.join(", ")}.` : "No mandatory dietary restriction active."
      ],
      whyRecommendedUr: [
        `\u0633\u0628 \u0633\u06D2 \u06A9\u0645 \u0630\u0627\u062A\u06CC \u0628\u062C\u0679 ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName}) \u06C1\u06D2\u06D4`,
        profile.vegetarianRequired ? `${profile.vegetarianMembers.join("\u060C ")} \u06A9\u06D2 \u0644\u06CC\u06D2 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0627\u0635\u0648\u0644 \u0644\u0627\u0632\u0645\u06CC \u06C1\u06D2\u06D4` : "\u06A9\u0648\u0626\u06CC \u0644\u0627\u0632\u0645\u06CC \u063A\u0630\u0627\u0626\u06CC \u067E\u0627\u0628\u0646\u062F\u06CC \u0646\u06C1\u06CC\u06BA\u06D4"
      ],
      whyRunnerUpSecondEn: "No runner-up available.",
      whyRunnerUpSecondUr: "\u06A9\u0648\u0626\u06CC \u0645\u062A\u0628\u0627\u062F\u0644 \u0622\u0641\u0631 \u062F\u0633\u062A\u06CC\u0627\u0628 \u0646\u06C1\u06CC\u06BA\u06D4",
      keyRejectionsEn: rejected.slice(0, 4).map((r) => `${r.offer.name}: ${r.rejectionReasons[0]?.detailEn}`),
      keyRejectionsUr: rejected.slice(0, 4).map((r) => `${r.offer.nameUr}: ${r.rejectionReasons[0]?.detailUr}`)
    };
  }
  const lowestMargin = Math.min(...recommended.memberChecks.map((m) => m.remaining));
  const vegNoteEn = profile.vegetarianRequired ? `Includes confirmed vegetarian option for ${profile.vegetarianMembers.join(", ")}.` : "No vegetarian restriction needed.";
  const vegNoteUr = profile.vegetarianRequired ? `${profile.vegetarianMembers.join("\u060C ")} \u06A9\u06D2 \u0644\u06CC\u06D2 \u062A\u0635\u062F\u06CC\u0642 \u0634\u062F\u06C1 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0622\u067E\u0634\u0646 \u0645\u0648\u062C\u0648\u062F \u06C1\u06D2\u06D4` : "\u06A9\u0633\u06CC \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u067E\u0627\u0628\u0646\u062F\u06CC \u06A9\u06CC \u0636\u0631\u0648\u0631\u062A \u0646\u06C1\u06CC\u06BA\u06D4";
  const matchedAreas = Array.from(
    new Set(recommended.memberChecks.filter((m) => m.areaMatch).map((m) => m.memberName))
  );
  const matchedCats = Array.from(
    new Set(recommended.memberChecks.filter((m) => m.categoryMatch).map((m) => m.memberName))
  );
  const whyRecommendedEn = [
    `Highest total group savings among valid offers: ${formatPkr(recommended.discountAmount)} saved (${recommended.savingsPercent}% off ${formatPkr(recommended.originalTotal)}).`,
    `Final cost is ${formatPkr(recommended.perPersonCost)} per person \u2014 all ${profile.memberCount} members remain within budget (tightest buffer: ${formatPkr(lowestMargin)} spare).`,
    vegNoteEn,
    `Matches ${matchedAreas.length > 0 ? `area preferences (${matchedAreas.join(", ")})` : "shared city access"}${matchedCats.length > 0 ? ` and food preferences (${matchedCats.join(", ")})` : ""}.`
  ];
  const whyRecommendedUr = [
    `\u062A\u0645\u0627\u0645 \u062F\u0631\u0633\u062A \u0622\u0641\u0631\u0632 \u0645\u06CC\u06BA \u0633\u0628 \u0633\u06D2 \u0632\u06CC\u0627\u062F\u06C1 \u06AF\u0631\u0648\u067E \u0628\u0686\u062A: ${formatPkr(recommended.discountAmount)} (${recommended.savingsPercent}% \u0631\u0639\u0627\u06CC\u062A ${formatPkr(recommended.originalTotal)} \u067E\u0631)\u06D4`,
    `\u0641\u06CC \u0641\u0631\u062F \u0622\u062E\u0631\u06CC \u0642\u06CC\u0645\u062A ${formatPkr(recommended.perPersonCost)} \u06C1\u06D2 \u2014 \u062A\u0645\u0627\u0645 ${profile.memberCount} \u0627\u0641\u0631\u0627\u062F \u0628\u062C\u0679 \u06A9\u06D2 \u0627\u0646\u062F\u0631 \u06C1\u06CC\u06BA (\u06A9\u0645 \u0633\u06D2 \u06A9\u0645 \u0627\u0636\u0627\u0641\u06CC \u0631\u0642\u0645: ${formatPkr(lowestMargin)})\u06D4`,
    vegNoteUr,
    `\u0645\u062C\u0645\u0648\u0639\u06CC \u067E\u0633\u0646\u062F\u06CC\u062F\u06AF\u06CC\u0648\u06BA \u0633\u06D2 \u0645\u0637\u0627\u0628\u0642\u062A \u0631\u06A9\u06BE\u062A\u06CC \u06C1\u06D2 \u0627\u0648\u0631 \u062A\u0645\u0627\u0645 \u0634\u0631\u0627\u0626\u0637 \u067E\u0648\u0631\u06CC \u06A9\u0631\u062A\u06CC \u06C1\u06D2\u06D4`
  ];
  const whyRunnerUpSecondEn = runnerUp ? `${runnerUp.offer.merchantName} saves ${formatPkr(runnerUp.discountAmount)} (${formatPkr(runnerUp.perPersonCost)}/person), which is ${formatPkr(recommended.discountAmount - runnerUp.discountAmount)} less total group savings than ${recommended.offer.merchantName}.` : "Only one eligible offer passed all checks.";
  const whyRunnerUpSecondUr = runnerUp ? `${runnerUp.offer.merchantNameUr} \u0645\u06CC\u06BA ${formatPkr(runnerUp.discountAmount)} \u06A9\u06CC \u0628\u0686\u062A (${formatPkr(runnerUp.perPersonCost)} \u0641\u06CC \u0641\u0631\u062F) \u06C1\u06D2 \u062C\u0648 ${recommended.offer.merchantNameUr} \u0633\u06D2 ${formatPkr(recommended.discountAmount - runnerUp.discountAmount)} \u06A9\u0645 \u06C1\u06D2\u06D4` : "\u0635\u0631\u0641 \u0627\u06CC\u06A9 \u06C1\u06CC \u0622\u0641\u0631 \u062A\u0645\u0627\u0645 \u0634\u0631\u0627\u0626\u0637 \u067E\u0631 \u067E\u0648\u0631\u06CC \u0627\u062A\u0631\u06CC\u06D4";
  const seenCodes = /* @__PURE__ */ new Set();
  const keyRejects = [];
  for (const r of rejected) {
    const primaryCode = r.rejectionReasons[0]?.code;
    if (primaryCode && !seenCodes.has(primaryCode)) {
      seenCodes.add(primaryCode);
      keyRejects.push(r);
    }
    if (keyRejects.length >= 5) break;
  }
  return {
    headlineEn: `Recommend ${recommended.offer.merchantName} \u2014 save ${formatPkr(recommended.discountAmount)} (${recommended.savingsPercent}%)`,
    headlineUr: `\u062A\u062C\u0648\u06CC\u0632 \u06A9\u0631\u062F\u06C1: ${recommended.offer.merchantNameUr} \u2014 \u0628\u0686\u062A ${formatPkr(recommended.discountAmount)} (${recommended.savingsPercent}%)`,
    whyRecommendedEn,
    whyRecommendedUr,
    whyRunnerUpSecondEn,
    whyRunnerUpSecondUr,
    keyRejectionsEn: keyRejects.map(
      (r) => `${r.offer.merchantName} (${r.offer.name}) \u2014 ${r.rejectionReasons[0]?.detailEn}`
    ),
    keyRejectionsUr: keyRejects.map(
      (r) => `${r.offer.merchantNameUr} (${r.offer.nameUr}) \u2014 ${r.rejectionReasons[0]?.detailUr}`
    )
  };
}
function runAgentPipeline(params) {
  const {
    label,
    members,
    offers,
    expiredOfferIds = [],
    targetDay = DEMO_TARGET_DAY,
    referenceDate = DEMO_REFERENCE_DATE,
    replanTrigger
  } = params;
  const steps = [];
  let seq = 1;
  if (replanTrigger) {
    steps.push({
      id: `step-${seq}`,
      stepNumber: seq++,
      tool: "replan_group_decision",
      titleEn: "Replan triggered by live changes",
      titleUr: "\u0644\u0627\u0626\u06CC\u0648 \u062A\u0628\u062F\u06CC\u0644\u06CC\u0648\u06BA \u06A9\u06D2 \u0628\u0639\u062F \u062F\u0648\u0628\u0627\u0631\u06C1 \u0645\u0646\u0635\u0648\u0628\u06C1 \u0628\u0646\u062F\u06CC",
      status: "warning",
      durationMs: 180,
      input: {
        expiredOfferIds,
        addedMember: {
          name: replanTrigger.addedMemberName,
          budget: replanTrigger.addedMemberBudget
        },
        preservedExistingMembers: members.length - 1
      },
      output: {
        action: "full_revalidation_and_recalc",
        expiredOffer: replanTrigger.expiredOfferName,
        newGroupSize: members.length,
        note: "All 5 previous member profiles preserved including Sara vegetarian rule."
      },
      summaryEn: `Removed expired "${replanTrigger.expiredOfferName}" and added ${replanTrigger.addedMemberName} (${formatPkr(replanTrigger.addedMemberBudget)} budget). Re-running full verification.`,
      summaryUr: `\u062E\u062A\u0645 \u0634\u062F\u06C1 \u0622\u0641\u0631 "${replanTrigger.expiredOfferName}" \u06C1\u0679\u0627 \u062F\u06CC \u06AF\u0626\u06CC \u0627\u0648\u0631 ${replanTrigger.addedMemberName} (${formatPkr(replanTrigger.addedMemberBudget)} \u0628\u062C\u0679) \u06A9\u0648 \u0634\u0627\u0645\u0644 \u06A9\u0631 \u06A9\u06D2 \u062F\u0648\u0628\u0627\u0631\u06C1 \u062C\u0627\u0646\u0686 \u06A9\u06CC \u062C\u0627 \u0631\u06C1\u06CC \u06C1\u06D2\u06D4`
    });
  }
  const profile = get_group_profile(members, targetDay, referenceDate);
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: "get_group_profile",
    titleEn: "Load group profile & hard rules",
    titleUr: "\u06AF\u0631\u0648\u067E \u067E\u0631\u0648\u0641\u0627\u0626\u0644 \u0627\u0648\u0631 \u0644\u0627\u0632\u0645\u06CC \u0634\u0631\u0627\u0626\u0637 \u0644\u0648\u0688 \u06A9\u0631\u06CC\u06BA",
    status: "completed",
    durationMs: 140,
    input: {
      groupName: profile.groupName,
      targetDay,
      referenceDate
    },
    output: {
      memberCount: profile.memberCount,
      totalBudget: formatPkr(profile.totalBudget),
      lowestIndividualBudget: `${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName})`,
      mandatoryVegetarian: profile.vegetarianRequired,
      vegetarianMembers: profile.vegetarianMembers,
      members: profile.members.map((m) => ({
        name: m.name,
        budget: m.budget,
        category: m.preferredCategory,
        area: m.preferredArea,
        vegOnly: m.vegetarianOnly
      }))
    },
    summaryEn: `Loaded ${profile.memberCount} members. Total budget ${formatPkr(profile.totalBudget)}. Lowest cap: ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName}). Vegetarian required: ${profile.vegetarianRequired ? profile.vegetarianMembers.join(", ") : "No"}.`,
    summaryUr: `${profile.memberCount} \u0627\u0641\u0631\u0627\u062F \u0644\u0648\u0688 \u06C1\u0648\u0626\u06D2\u06D4 \u06A9\u0644 \u0628\u062C\u0679 ${formatPkr(profile.totalBudget)}\u06D4 \u06A9\u0645 \u062A\u0631\u06CC\u0646 \u062D\u062F: ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName})\u06D4`
  });
  const searchResult = search_eligible_offers(offers, profile, expiredOfferIds);
  const uniqueMerchantsCount = new Set(offers.map((o) => o.merchantId)).size;
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: "search_eligible_offers",
    titleEn: "Search Peshawar merchant offers",
    titleUr: "\u067E\u0634\u0627\u0648\u0631 \u0645\u0631\u0686\u0646\u0679 \u0622\u0641\u0631\u0632 \u062A\u0644\u0627\u0634 \u06A9\u0631\u06CC\u06BA",
    status: "completed",
    durationMs: 210,
    input: {
      catalogSource: "MOCK_DATA_PESHAWAR_MERCHANTS",
      areas: searchResult.areasCovered,
      groupSize: profile.memberCount,
      requireVegetarian: profile.vegetarianRequired
    },
    output: {
      offersScanned: searchResult.totalCatalogCount,
      merchantsCount: uniqueMerchantsCount,
      flaggedNoVegetarian: searchResult.quickFilteredOutVegetarian,
      forcedExpiredCount: expiredOfferIds.length
    },
    summaryEn: `Scanned ${searchResult.totalCatalogCount} mock offers across ${uniqueMerchantsCount} Peshawar merchants in 5 areas (${searchResult.quickFilteredOutVegetarian} lack vegetarian options).`,
    summaryUr: `5 \u0639\u0644\u0627\u0642\u0648\u06BA \u06A9\u06D2 ${uniqueMerchantsCount} \u0641\u0631\u0636\u06CC \u0645\u0631\u0686\u0646\u0679\u0633 \u06A9\u06CC ${searchResult.totalCatalogCount} \u0622\u0641\u0631\u0632 \u0627\u0633\u06A9\u06CC\u0646 \u06A9\u06CC \u06AF\u0626\u06CC\u06BA (${searchResult.quickFilteredOutVegetarian} \u0645\u06CC\u06BA \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0622\u067E\u0634\u0646 \u0646\u06C1\u06CC\u06BA)\u06D4`
  });
  const evaluatedOffers = offers.map(
    (offer) => calculate_group_savings(offer, profile, expiredOfferIds)
  );
  const ruleValidCount = evaluatedOffers.filter((e) => e.isRuleValid).length;
  const reasonCounts = {};
  for (const e of evaluatedOffers) {
    for (const r of e.rejectionReasons) {
      reasonCounts[r.code] = (reasonCounts[r.code] || 0) + 1;
    }
  }
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: "validate_offer",
    titleEn: "Validate expiry, weekday, spend & exclusions",
    titleUr: "\u0645\u0639\u06CC\u0627\u062F\u060C \u062F\u0646\u060C \u06A9\u0645 \u0627\u0632 \u06A9\u0645 \u062E\u0631\u0686 \u0627\u0648\u0631 \u067E\u0627\u0628\u0646\u062F\u06CC\u0627\u06BA \u0686\u06CC\u06A9 \u06A9\u0631\u06CC\u06BA",
    status: "completed",
    durationMs: 260,
    input: {
      checks: ["expiry", "weekday", "minSpend", "exclusions", "redemptionLimit", "vegetarianOption"],
      referenceDate,
      targetDay,
      offersToValidate: evaluatedOffers.length
    },
    output: {
      passedBusinessRules: ruleValidCount,
      failedBusinessRules: evaluatedOffers.length - ruleValidCount,
      failureBreakdown: reasonCounts
    },
    summaryEn: `${ruleValidCount} offers passed all merchant rules; ${evaluatedOffers.length - ruleValidCount} rejected for expiry, weekday, min spend, exclusions, vegetarian rule, or redemption cap.`,
    summaryUr: `${ruleValidCount} \u0622\u0641\u0631\u0632 \u06A9\u0627\u0631\u0648\u0628\u0627\u0631\u06CC \u0634\u0631\u0627\u0626\u0637 \u067E\u0631 \u067E\u0648\u0631\u06CC \u0627\u062A\u0631\u06CC\u06BA\u061B ${evaluatedOffers.length - ruleValidCount} \u0622\u0641\u0631\u0632 \u0645\u0633\u062A\u0631\u062F \u06C1\u0648 \u06AF\u0626\u06CC\u06BA\u06D4`
  });
  const overBudgetAfterRules = evaluatedOffers.filter(
    (e) => e.isRuleValid && !e.allMembersWithinBudget
  );
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: "calculate_group_savings",
    titleEn: "Compute exact totals, caps & per-member budgets",
    titleUr: "\u062F\u0631\u0633\u062A \u0628\u0686\u062A \u0627\u0648\u0631 \u06C1\u0631 \u0641\u0631\u062F \u06A9\u06D2 \u0628\u062C\u0679 \u06A9\u0627 \u062D\u0633\u0627\u0628 \u0644\u06AF\u0627\u0626\u06CC\u06BA",
    status: "completed",
    durationMs: 220,
    input: {
      formula: "finalTotal = originalTotal - min(rawDiscount, maxDiscount)",
      groupSize: profile.memberCount,
      perMemberCheck: `every member budget >= ceil(finalTotal / ${profile.memberCount})`
    },
    output: {
      calculatedOffers: ruleValidCount,
      overBudgetBlocked: overBudgetAfterRules.length,
      overBudgetExamples: overBudgetAfterRules.slice(0, 4).map((e) => ({
        offer: e.offer.name,
        perPerson: formatPkr(e.perPersonCost),
        failedMembers: e.overBudgetMembers.map((m) => `${m.memberName} (${formatPkr(m.budget)})`)
      }))
    },
    summaryEn: `Verified math in code for all offers. Blocked ${overBudgetAfterRules.length} otherwise-valid offer(s) where at least one member would exceed budget.`,
    summaryUr: `\u062A\u0645\u0627\u0645 \u0622\u0641\u0631\u0632 \u06A9\u0627 \u062D\u0633\u0627\u0628 \u06A9\u0648\u0688 \u0645\u06CC\u06BA \u0644\u06AF\u0627\u06CC\u0627 \u06AF\u06CC\u0627\u06D4 ${overBudgetAfterRules.length} \u0622\u0641\u0631\u0632 \u06A9\u0648 \u0628\u062C\u0679 \u0633\u06D2 \u062A\u062C\u0627\u0648\u0632 \u06A9\u06CC \u0648\u062C\u06C1 \u0633\u06D2 \u0631\u0648\u06A9 \u062F\u06CC\u0627 \u06AF\u06CC\u0627\u06D4`
  });
  const comparison = compare_group_options(evaluatedOffers);
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: "compare_group_options",
    titleEn: "Compare top 2 eligible affordable plans",
    titleUr: "\u0628\u06C1\u062A\u0631\u06CC\u0646 2 \u0642\u0627\u0628\u0644\u0650 \u0639\u0645\u0644 \u0645\u0646\u0635\u0648\u0628\u0648\u06BA \u06A9\u0627 \u0645\u0648\u0627\u0632\u0646\u06C1 \u06A9\u0631\u06CC\u06BA",
    status: comparison.recommended ? "completed" : "warning",
    durationMs: 170,
    input: {
      eligibleCount: comparison.eligible.length,
      rankBy: ["discountAmountDesc", "preferenceMatchesDesc", "perPersonCostAsc"]
    },
    output: {
      topPlan: comparison.recommended ? {
        merchant: comparison.recommended.offer.merchantName,
        offer: comparison.recommended.offer.name,
        originalTotal: formatPkr(comparison.recommended.originalTotal),
        discount: formatPkr(comparison.recommended.discountAmount),
        finalTotal: formatPkr(comparison.recommended.finalTotal),
        savingsPercent: `${comparison.recommended.savingsPercent}%`,
        perPersonCost: formatPkr(comparison.recommended.perPersonCost)
      } : null,
      runnerUp: comparison.runnerUp ? {
        merchant: comparison.runnerUp.offer.merchantName,
        offer: comparison.runnerUp.offer.name,
        originalTotal: formatPkr(comparison.runnerUp.originalTotal),
        discount: formatPkr(comparison.runnerUp.discountAmount),
        finalTotal: formatPkr(comparison.runnerUp.finalTotal),
        savingsPercent: `${comparison.runnerUp.savingsPercent}%`,
        perPersonCost: formatPkr(comparison.runnerUp.perPersonCost)
      } : null
    },
    summaryEn: comparison.recommended ? `Selected ${comparison.recommended.offer.merchantName} (${formatPkr(comparison.recommended.perPersonCost)}/pp, save ${formatPkr(comparison.recommended.discountAmount)}) over ${comparison.runnerUp ? comparison.runnerUp.offer.merchantName : "no runner-up"}.` : "No eligible affordable offer remained after strict checks.",
    summaryUr: comparison.recommended ? `${comparison.recommended.offer.merchantNameUr} (${formatPkr(comparison.recommended.perPersonCost)} \u0641\u06CC \u0641\u0631\u062F\u060C \u0628\u0686\u062A ${formatPkr(comparison.recommended.discountAmount)}) \u06A9\u0648 \u0633\u0631\u0641\u06C1\u0631\u0633\u062A \u0645\u0646\u062A\u062E\u0628 \u06A9\u06CC\u0627 \u06AF\u06CC\u0627\u06D4` : "\u0633\u062E\u062A \u0634\u0631\u0627\u0626\u0637 \u06A9\u06D2 \u0628\u0639\u062F \u06A9\u0648\u0626\u06CC \u0645\u0646\u0627\u0633\u0628 \u0622\u0641\u0631 \u062F\u0633\u062A\u06CC\u0627\u0628 \u0646\u06C1\u06CC\u06BA \u0631\u06C1\u06CC\u06D4"
  });
  const explanation = explain_decision(
    profile,
    comparison.recommended,
    comparison.runnerUp,
    comparison.rejected
  );
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: "explain_decision",
    titleEn: "Explain recommendation & request human approval",
    titleUr: "\u0641\u06CC\u0635\u0644\u06D2 \u06A9\u06CC \u0648\u0636\u0627\u062D\u062A \u06A9\u0631\u06CC\u06BA \u0627\u0648\u0631 \u0635\u0627\u0631\u0641 \u06A9\u06CC \u0645\u0646\u0638\u0648\u0631\u06CC \u0644\u06CC\u06BA",
    status: "completed",
    durationMs: 150,
    input: {
      includeRejectedSummary: true,
      requireHumanApprovalBeforeClaim: true
    },
    output: {
      headline: explanation.headlineEn,
      reasonsCount: explanation.whyRecommendedEn.length,
      rejectedCount: comparison.rejected.length,
      claimStatus: "AWAITING_USER_APPROVAL_SIMULATED_ONLY"
    },
    summaryEn: `${explanation.headlineEn}. Ready for user approval before simulated claim.`,
    summaryUr: `${explanation.headlineUr}\u06D4 \u0641\u0631\u0636\u06CC \u06A9\u0644\u06CC\u0645 \u0633\u06D2 \u067E\u06C1\u0644\u06D2 \u0622\u067E \u06A9\u06CC \u0645\u0646\u0638\u0648\u0631\u06CC \u062F\u0631\u06A9\u0627\u0631 \u06C1\u06D2\u06D4`
  });
  return {
    snapshot: {
      label,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      profile,
      expiredOfferIds,
      evaluatedOffers,
      eligibleOffers: comparison.eligible,
      rejectedOffers: comparison.rejected,
      topTwo: comparison.topTwo,
      recommended: comparison.recommended,
      runnerUp: comparison.runnerUp,
      explanation
    },
    steps
  };
}
function replan_group_decision(beforeSnapshot, allOffers) {
  const offerToExpire = beforeSnapshot.recommended?.offer ?? allOffers[0];
  const updatedExpiredIds = Array.from(
    /* @__PURE__ */ new Set([...beforeSnapshot.expiredOfferIds, offerToExpire.id])
  );
  const hasUsman = beforeSnapshot.profile.members.some((m) => m.id === USMAN_MEMBER.id);
  const updatedMembers = hasUsman ? beforeSnapshot.profile.members : [...beforeSnapshot.profile.members, USMAN_MEMBER];
  const { snapshot: afterSnapshot, steps } = runAgentPipeline({
    label: "After Change (Expired + Usman Joined)",
    members: updatedMembers,
    offers: allOffers,
    expiredOfferIds: updatedExpiredIds,
    targetDay: beforeSnapshot.profile.targetDay,
    referenceDate: beforeSnapshot.profile.referenceDate,
    replanTrigger: {
      expiredOfferName: `${offerToExpire.merchantName} \u2014 ${offerToExpire.name}`,
      addedMemberName: USMAN_MEMBER.name,
      addedMemberBudget: USMAN_MEMBER.budget
    }
  });
  const beforeEligibleIds = new Set(beforeSnapshot.eligibleOffers.map((e) => e.offer.id));
  const newlyRejectedOffers = afterSnapshot.rejectedOffers.filter(
    (e) => beforeEligibleIds.has(e.offer.id)
  );
  const beforeSavings = beforeSnapshot.recommended?.discountAmount ?? 0;
  const afterSavings = afterSnapshot.recommended?.discountAmount ?? 0;
  const beforePP = beforeSnapshot.recommended?.perPersonCost ?? 0;
  const afterPP = afterSnapshot.recommended?.perPersonCost ?? 0;
  const changes = [
    {
      type: "expired",
      titleEn: "Previous Best Offer Expired",
      titleUr: "\u067E\u0686\u06BE\u0644\u06CC \u0628\u06C1\u062A\u0631\u06CC\u0646 \u0622\u0641\u0631 \u062E\u062A\u0645 \u06C1\u0648 \u06AF\u0626\u06CC",
      detailEn: `${offerToExpire.merchantName} ("${offerToExpire.name}") was invalidated and moved to Rejected Offers.`,
      detailUr: `${offerToExpire.merchantNameUr} ("${offerToExpire.nameUr}") \u062E\u062A\u0645 \u06C1\u0648 \u06A9\u0631 \u0645\u0633\u062A\u0631\u062F \u0634\u062F\u06C1 \u0622\u0641\u0631\u0632 \u0645\u06CC\u06BA \u0645\u0646\u062A\u0642\u0644 \u06C1\u0648 \u06AF\u0626\u06CC\u06D4`
    },
    {
      type: "member",
      titleEn: "Usman Joined as 6th Member",
      titleUr: "\u0639\u062B\u0645\u0627\u0646 \u0686\u06BE\u0679\u06D2 \u0641\u0631\u062F \u06A9\u06D2 \u0637\u0648\u0631 \u067E\u0631 \u0634\u0627\u0645\u0644 \u06C1\u0648\u0627",
      detailEn: `Added Usman (${formatPkr(USMAN_MEMBER.budget)}, Fast food, Hayatabad). All previous 5 member profiles including Sara\u2019s vegetarian rule stayed unchanged.`,
      detailUr: `\u0639\u062B\u0645\u0627\u0646 (${formatPkr(USMAN_MEMBER.budget)}\u060C \u0641\u0627\u0633\u0679 \u0641\u0648\u0688\u060C \u062D\u06CC\u0627\u062A \u0622\u0628\u0627\u062F) \u0634\u0627\u0645\u0644 \u06C1\u0648\u0627\u06D4 \u0628\u0627\u0642\u06CC \u062A\u0645\u0627\u0645 5 \u0627\u0641\u0631\u0627\u062F \u0627\u0648\u0631 \u0633\u0627\u0631\u06C1 \u06A9\u0627 \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0627\u0635\u0648\u0644 \u0628\u0631\u0642\u0631\u0627\u0631 \u0631\u06C1\u06D2\u06D4`
    },
    {
      type: "budget",
      titleEn: "Lowest Individual Budget Dropped",
      titleUr: "\u06A9\u0645 \u062A\u0631\u06CC\u0646 \u0630\u0627\u062A\u06CC \u0628\u062C\u0679 \u06A9\u0645 \u06C1\u0648 \u06AF\u06CC\u0627",
      detailEn: `Ceiling tightened from ${formatPkr(beforeSnapshot.profile.minIndividualBudget)} to ${formatPkr(afterSnapshot.profile.minIndividualBudget)}/person, blocking ${newlyRejectedOffers.length} previously eligible offer(s).`,
      detailUr: `\u0641\u06CC \u0641\u0631\u062F \u062D\u062F ${formatPkr(beforeSnapshot.profile.minIndividualBudget)} \u0633\u06D2 \u06A9\u0645 \u06C1\u0648 \u06A9\u0631 ${formatPkr(afterSnapshot.profile.minIndividualBudget)} \u0631\u06C1 \u06AF\u0626\u06CC\u060C \u062C\u0633 \u0633\u06D2 ${newlyRejectedOffers.length} \u0622\u0641\u0631\u0632 \u0645\u0632\u06CC\u062F \u0645\u0633\u062A\u0631\u062F \u06C1\u0648 \u06AF\u0626\u06CC\u06BA\u06D4`
    },
    {
      type: "recommendation",
      titleEn: "New Winner Selected Automatically",
      titleUr: "\u062E\u0648\u062F\u06A9\u0627\u0631 \u0637\u0648\u0631 \u067E\u0631 \u0646\u0626\u06CC \u0628\u06C1\u062A\u0631\u06CC\u0646 \u0622\u0641\u0631 \u0645\u0646\u062A\u062E\u0628 \u06C1\u0648\u0626\u06CC",
      detailEn: afterSnapshot.recommended ? `Switched from ${offerToExpire.merchantName} to ${afterSnapshot.recommended.offer.merchantName} (${afterSnapshot.recommended.offer.area}) with verified vegetarian support.` : "No offer met all constraints.",
      detailUr: afterSnapshot.recommended ? `${offerToExpire.merchantNameUr} \u06A9\u06D2 \u0628\u062C\u0627\u0626\u06D2 ${afterSnapshot.recommended.offer.merchantNameUr} (${afterSnapshot.recommended.offer.area}) \u06A9\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u06CC\u0627 \u06AF\u06CC\u0627\u06D4` : "\u06A9\u0648\u0626\u06CC \u0622\u0641\u0631 \u062A\u0645\u0627\u0645 \u0634\u0631\u0627\u0626\u0637 \u067E\u0648\u0631\u06CC \u0646\u06C1 \u06A9\u0631 \u0633\u06A9\u06CC\u06D4"
    },
    {
      type: "savings",
      titleEn: "Recalculated Per-Person Cost & Savings",
      titleUr: "\u0641\u06CC \u0641\u0631\u062F \u0642\u06CC\u0645\u062A \u0627\u0648\u0631 \u0628\u0686\u062A \u06A9\u0627 \u0646\u06CC\u0627 \u062D\u0633\u0627\u0628",
      detailEn: `Per-person cost changed from ${formatPkr(beforePP)} to ${formatPkr(afterPP)} (${afterPP <= beforePP ? `saves ${formatPkr(beforePP - afterPP)}/person` : `+${formatPkr(afterPP - beforePP)}/person`}). Total savings moved from ${formatPkr(beforeSavings)} to ${formatPkr(afterSavings)}.`,
      detailUr: `\u0641\u06CC \u0641\u0631\u062F \u0642\u06CC\u0645\u062A ${formatPkr(beforePP)} \u0633\u06D2 ${formatPkr(afterPP)} \u06C1\u0648 \u06AF\u0626\u06CC\u06D4 \u06A9\u0644 \u0628\u0686\u062A ${formatPkr(beforeSavings)} \u0633\u06D2 ${formatPkr(afterSavings)} \u06C1\u0648 \u06AF\u0626\u06CC\u06D4`
    }
  ];
  return {
    comparison: {
      before: beforeSnapshot,
      after: afterSnapshot,
      changes,
      newlyRejectedOffers,
      savingsDeltaPkr: afterSavings - beforeSavings,
      perPersonDeltaPkr: afterPP - beforePP
    },
    updatedMembers,
    updatedExpiredIds,
    steps
  };
}

// server/geminiAgent.ts
var GEMINI_AGENT_MODEL = "gemini-helium";
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "" || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets."
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
}
var GDA_TOOLS = [
  {
    type: "function",
    name: "get_group_profile",
    description: "Loads the current group members, computes total budget, lowest individual budget cap, mandatory vegetarian constraints, and area/food preferences.",
    parameters: {
      type: "object",
      properties: {
        targetDay: {
          type: "string",
          description: "Target outing day of week, e.g. Saturday."
        },
        referenceDate: {
          type: "string",
          description: "Reference date in YYYY-MM-DD format used for expiry checks."
        }
      },
      required: ["targetDay", "referenceDate"]
    }
  },
  {
    type: "function",
    name: "search_eligible_offers",
    description: "Searches the fictional Peshawar merchant mock catalog (14 merchants, 32 dining & activity offers) and reports total catalog size and vegetarian availability flags.",
    parameters: {
      type: "object",
      properties: {
        areaFilter: {
          type: "string",
          description: 'Optional Peshawar area filter, or "all" for all 5 neighborhoods.'
        },
        requireVegetarian: {
          type: "boolean",
          description: "Whether to count/flag offers that lack a vegetarian option."
        }
      },
      required: ["requireVegetarian"]
    }
  },
  {
    type: "function",
    name: "validate_offer",
    description: "Validates all offers (or a specific offerId) against expiry date, valid weekday, minimum spend, excluded products, redemption cap, min group size, and mandatory vegetarian rule.",
    parameters: {
      type: "object",
      properties: {
        offerId: {
          type: "string",
          description: 'Optional specific offer ID (e.g. "off-01"). Omit or pass "all" to validate the entire catalog.'
        }
      },
      required: []
    }
  },
  {
    type: "function",
    name: "calculate_group_savings",
    description: "Runs deterministic code arithmetic for original total, discount (respecting BOGO/% off/fixed/group/free item and maxDiscount cap), final total, savings %, per-person cost, and individual budget checks for every member.",
    parameters: {
      type: "object",
      properties: {
        offerId: {
          type: "string",
          description: 'Optional specific offer ID. Omit or pass "all" to calculate across all offers.'
        }
      },
      required: []
    }
  },
  {
    type: "function",
    name: "compare_group_options",
    description: "Ranks strictly eligible and universally affordable offers (never marking an offer affordable if even one member exceeds budget) and returns the top 2 plans plus rejected offers breakdown.",
    parameters: {
      type: "object",
      properties: {
        topN: {
          type: "number",
          description: "Number of top eligible plans to compare (default 2)."
        }
      },
      required: []
    }
  },
  {
    type: "function",
    name: "replan_group_decision",
    description: "Handles live unexpected changes by marking the previous winning offer expired, adding Usman (PKR 1,000) as the 6th member while preserving the original 5 member profiles, re-validating all offers, recalculating savings, and returning BEFORE vs AFTER comparison.",
    parameters: {
      type: "object",
      properties: {
        reason: {
          type: "string",
          description: "Short description of the trigger causing the replan."
        }
      },
      required: ["reason"]
    }
  }
];
function buildSystemInstruction(language, isReplan) {
  const langInstruction = language === "ur" ? "Respond strictly in clear, natural Urdu (\u0627\u0631\u062F\u0648) using accurate PKR figures returned by the tools. Keep merchant/tool names readable." : "Respond in crisp, concise English suitable for BuildSprint 2026 judges using accurate PKR figures returned by the tools.";
  return [
    "You are the Group Discussion Agent (GDA) orchestrator for BuildSprint 2026.",
    "You MUST orchestrate the provided function tools to inspect the group, search offers, validate rules, calculate savings, compare options, and (when requested) replan.",
    isReplan ? "CRITICAL: First call replan_group_decision to apply the expired offer + Usman (PKR 1,000) joining, then summarize the BEFORE vs AFTER delta using ONLY exact tool numbers." : "CRITICAL: Call get_group_profile, search_eligible_offers, validate_offer, calculate_group_savings, and compare_group_options before writing your final recommendation.",
    "NEVER invent, estimate, or alter any PKR number, discount, percentage, or per-person cost \u2014 copy every figure strictly from tool results.",
    "NEVER mark an offer affordable if even one member exceeds their individual budget.",
    "Sara\u2019s vegetarian requirement is mandatory when present in the group profile.",
    "Ask the user for explicit approval before simulating any reward claim; remind them this uses fictional mock data (not real BOGO Liv promotions).",
    langInstruction,
    "Format your final answer as 3\u20135 concise sentences/bullets: recommended winner & savings, runner-up comparison, key rejected reasons (including vegetarian/expiry/budget), and approval prompt."
  ].join(" ");
}
function summarizeTextFromSteps(steps) {
  if (!Array.isArray(steps)) return "";
  const chunks = [];
  for (const step of steps) {
    if (step && typeof step === "object" && step.type === "model_output") {
      const content = step.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block && typeof block === "object" && block.type === "text" && typeof block.text === "string") {
            chunks.push(block.text);
          }
        }
      }
    }
  }
  return chunks.join("").trim();
}
function buildSnapshotFromEvaluated(label, members, expiredOfferIds, targetDay, referenceDate) {
  const profile = get_group_profile(members, targetDay, referenceDate);
  const evaluatedOffers = MOCK_OFFERS.map(
    (offer) => calculate_group_savings(offer, profile, expiredOfferIds)
  );
  const comparison = compare_group_options(evaluatedOffers);
  const explanation = explain_decision(
    profile,
    comparison.recommended,
    comparison.runnerUp,
    comparison.rejected
  );
  return {
    label,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    profile,
    expiredOfferIds,
    evaluatedOffers,
    eligibleOffers: comparison.eligible,
    rejectedOffers: comparison.rejected,
    topTwo: comparison.topTwo,
    recommended: comparison.recommended,
    runnerUp: comparison.runnerUp,
    explanation
  };
}
async function createInteractionWithRetry(ai, payload, maxAttempts = 2) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.interactions.create(payload);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|503|500|timeout|overloaded|fetch failed/i.test(msg);
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr;
}
async function runGeminiAgent(params) {
  const ai = getGeminiClient();
  const targetDay = params.targetDay || DEMO_TARGET_DAY;
  const referenceDate = params.referenceDate || DEMO_REFERENCE_DATE;
  const isReplan = params.mode === "replan";
  const baseSnapshot = buildSnapshotFromEvaluated(
    isReplan ? "Before Change (5 Members)" : "Current Plan",
    params.members,
    params.expiredOfferIds,
    targetDay,
    referenceDate
  );
  let currentSnapshot = baseSnapshot;
  let comparisonResult;
  let updatedMembers;
  let updatedExpiredIds;
  const toolSteps = [];
  let seq = 1;
  const executeTool = (name, rawArgs, callId) => {
    const start = Date.now();
    let resultPayload = {};
    let titleEn = name;
    let titleUr = name;
    let summaryEn = "";
    let summaryUr = "";
    let status = "completed";
    switch (name) {
      case "get_group_profile": {
        const prof = get_group_profile(currentSnapshot.profile.members, targetDay, referenceDate);
        resultPayload = {
          memberCount: prof.memberCount,
          totalBudgetPkr: prof.totalBudget,
          minIndividualBudgetPkr: prof.minIndividualBudget,
          minBudgetMember: prof.minBudgetMemberName,
          vegetarianRequired: prof.vegetarianRequired,
          vegetarianMembers: prof.vegetarianMembers,
          members: prof.members.map((m) => ({
            name: m.name,
            budget: m.budget,
            category: m.preferredCategory,
            area: m.preferredArea,
            vegetarianOnly: m.vegetarianOnly
          }))
        };
        titleEn = "Load group profile & hard rules";
        titleUr = "\u06AF\u0631\u0648\u067E \u067E\u0631\u0648\u0641\u0627\u0626\u0644 \u0627\u0648\u0631 \u0644\u0627\u0632\u0645\u06CC \u0634\u0631\u0627\u0626\u0637 \u0644\u0648\u0688 \u06A9\u0631\u06CC\u06BA";
        summaryEn = `Loaded ${prof.memberCount} members (total ${formatPkr(prof.totalBudget)}, lowest cap ${formatPkr(prof.minIndividualBudget)} for ${prof.minBudgetMemberName}). Veg required: ${prof.vegetarianRequired ? prof.vegetarianMembers.join(", ") : "No"}.`;
        summaryUr = `${prof.memberCount} \u0627\u0641\u0631\u0627\u062F \u0644\u0648\u0688 \u06C1\u0648\u0626\u06D2 (\u06A9\u0644 \u0628\u062C\u0679 ${formatPkr(prof.totalBudget)}\u060C \u06A9\u0645 \u062A\u0631\u06CC\u0646 \u062D\u062F ${formatPkr(prof.minIndividualBudget)} ${prof.minBudgetMemberName} \u06A9\u06D2 \u0644\u06CC\u06D2)\u06D4`;
        break;
      }
      case "search_eligible_offers": {
        const areaArg = typeof rawArgs.areaFilter === "string" ? rawArgs.areaFilter : "all";
        const scopedOffers = areaArg && areaArg !== "all" ? MOCK_OFFERS.filter((o) => o.area.toLowerCase() === areaArg.toLowerCase()) : MOCK_OFFERS;
        const sr = search_eligible_offers(
          scopedOffers,
          currentSnapshot.profile,
          currentSnapshot.expiredOfferIds
        );
        const merchantCount = new Set(scopedOffers.map((o) => o.merchantId)).size;
        resultPayload = {
          offersScanned: sr.totalCatalogCount,
          merchantsCount: merchantCount,
          areasCovered: sr.areasCovered,
          flaggedNoVegetarian: sr.quickFilteredOutVegetarian,
          explicitlyExpiredIds: sr.explicitlyExpiredIds,
          sampleActivityOffers: scopedOffers.filter((o) => o.category === "Activity").map((o) => ({ id: o.id, merchant: o.merchantName, name: o.name, area: o.area }))
        };
        titleEn = "Search Peshawar dining & activity offers";
        titleUr = "\u067E\u0634\u0627\u0648\u0631 \u06A9\u06D2 \u06A9\u06BE\u0627\u0646\u0648\u06BA \u0627\u0648\u0631 \u062A\u0641\u0631\u06CC\u062D\u06CC \u0622\u0641\u0631\u0632 \u062A\u0644\u0627\u0634 \u06A9\u0631\u06CC\u06BA";
        summaryEn = `Scanned ${sr.totalCatalogCount} mock offers across ${merchantCount} merchants (${sr.quickFilteredOutVegetarian} lack vegetarian options).`;
        summaryUr = `${merchantCount} \u0641\u0631\u0636\u06CC \u0645\u0631\u0686\u0646\u0679\u0633 \u06A9\u06CC ${sr.totalCatalogCount} \u0622\u0641\u0631\u0632 \u0627\u0633\u06A9\u06CC\u0646 \u06A9\u06CC \u06AF\u0626\u06CC\u06BA (${sr.quickFilteredOutVegetarian} \u0645\u06CC\u06BA \u0633\u0628\u0632\u06CC \u062E\u0648\u0631 \u0622\u067E\u0634\u0646 \u0646\u06C1\u06CC\u06BA)\u06D4`;
        break;
      }
      case "validate_offer": {
        const offerId = typeof rawArgs.offerId === "string" ? rawArgs.offerId : "all";
        if (offerId && offerId !== "all") {
          const found = MOCK_OFFERS.find((o) => o.id === offerId);
          if (!found) {
            resultPayload = { error: `Offer ${offerId} not found.` };
            status = "failed";
            summaryEn = `Offer ${offerId} was not found.`;
            summaryUr = `\u0622\u0641\u0631 ${offerId} \u0646\u06C1\u06CC\u06BA \u0645\u0644\u06CC\u06D4`;
          } else {
            const v = validate_offer(
              found,
              currentSnapshot.profile,
              currentSnapshot.expiredOfferIds
            );
            resultPayload = {
              offerId: found.id,
              merchant: found.merchantName,
              isRuleValid: v.isRuleValid,
              rejectionReasons: v.rejectionReasons.map((r) => ({ code: r.code, detail: r.detailEn }))
            };
            summaryEn = v.isRuleValid ? `${found.merchantName} passed all merchant rules.` : `${found.merchantName} failed: ${v.rejectionReasons.map((r) => r.code).join(", ")}.`;
            summaryUr = v.isRuleValid ? `${found.merchantNameUr} \u062A\u0645\u0627\u0645 \u0634\u0631\u0627\u0626\u0637 \u067E\u0631 \u067E\u0648\u0631\u06CC \u0627\u062A\u0631\u06CC\u06D4` : `${found.merchantNameUr} \u0645\u0633\u062A\u0631\u062F \u06C1\u0648\u0626\u06CC: ${v.rejectionReasons.map((r) => r.code).join("\u060C ")}\u06D4`;
          }
        } else {
          const breakdown = {};
          let passed = 0;
          for (const o of MOCK_OFFERS) {
            const v = validate_offer(o, currentSnapshot.profile, currentSnapshot.expiredOfferIds);
            if (v.isRuleValid) passed++;
            else v.rejectionReasons.forEach((r) => breakdown[r.code] = (breakdown[r.code] || 0) + 1);
          }
          resultPayload = {
            totalValidated: MOCK_OFFERS.length,
            passedBusinessRules: passed,
            failedBusinessRules: MOCK_OFFERS.length - passed,
            failureBreakdown: breakdown
          };
          summaryEn = `Validated ${MOCK_OFFERS.length} offers: ${passed} passed rules, ${MOCK_OFFERS.length - passed} rejected.`;
          summaryUr = `${MOCK_OFFERS.length} \u0622\u0641\u0631\u0632 \u06A9\u06CC \u062C\u0627\u0646\u0686: ${passed} \u067E\u0627\u0633\u060C ${MOCK_OFFERS.length - passed} \u0645\u0633\u062A\u0631\u062F\u06D4`;
        }
        titleEn = "Validate expiry, weekday, spend & exclusions";
        titleUr = "\u0645\u0639\u06CC\u0627\u062F\u060C \u062F\u0646\u060C \u06A9\u0645 \u0627\u0632 \u06A9\u0645 \u062E\u0631\u0686 \u0627\u0648\u0631 \u067E\u0627\u0628\u0646\u062F\u06CC\u0627\u06BA \u0686\u06CC\u06A9 \u06A9\u0631\u06CC\u06BA";
        break;
      }
      case "calculate_group_savings": {
        const offerId = typeof rawArgs.offerId === "string" ? rawArgs.offerId : "all";
        const targetEvaluated = offerId && offerId !== "all" ? currentSnapshot.evaluatedOffers.filter((e) => e.offer.id === offerId) : currentSnapshot.evaluatedOffers;
        const ruleValid = targetEvaluated.filter((e) => e.isRuleValid);
        const overBudgetCount = ruleValid.filter((e) => !e.allMembersWithinBudget).length;
        resultPayload = {
          groupSize: currentSnapshot.profile.memberCount,
          calculatedCount: ruleValid.length,
          overBudgetBlocked: overBudgetCount,
          topCalculatedPlans: ruleValid.filter((e) => e.allMembersWithinBudget).sort((a, b) => b.discountAmount - a.discountAmount).slice(0, 5).map((e) => ({
            id: e.offer.id,
            merchant: e.offer.merchantName,
            offer: e.offer.name,
            category: e.offer.category,
            area: e.offer.area,
            originalTotal: e.originalTotal,
            discountAmount: e.discountAmount,
            discountCapped: e.discountCapped,
            finalTotal: e.finalTotal,
            savingsPercent: e.savingsPercent,
            perPersonCost: e.perPersonCost,
            allMembersWithinBudget: e.allMembersWithinBudget
          })),
          overBudgetExamples: ruleValid.filter((e) => !e.allMembersWithinBudget).slice(0, 4).map((e) => ({
            merchant: e.offer.merchantName,
            perPersonCost: e.perPersonCost,
            failedMembers: e.overBudgetMembers.map((m) => `${m.memberName} (${formatPkr(m.budget)})`)
          }))
        };
        titleEn = "Calculate exact totals & per-member budgets";
        titleUr = "\u062F\u0631\u0633\u062A \u0628\u0686\u062A \u0627\u0648\u0631 \u06C1\u0631 \u0641\u0631\u062F \u06A9\u06D2 \u0628\u062C\u0679 \u06A9\u0627 \u062D\u0633\u0627\u0628 \u0644\u06AF\u0627\u0626\u06CC\u06BA";
        summaryEn = `Calculated exact math for ${ruleValid.length} rule-valid offers. Blocked ${overBudgetCount} offer(s) where at least one member exceeds budget.`;
        summaryUr = `${ruleValid.length} \u062F\u0631\u0633\u062A \u0622\u0641\u0631\u0632 \u06A9\u0627 \u062D\u0633\u0627\u0628 \u0645\u06A9\u0645\u0644\u06D4 ${overBudgetCount} \u0622\u0641\u0631\u0632 \u0628\u062C\u0679 \u0633\u06D2 \u062A\u062C\u0627\u0648\u0632 \u06A9\u06CC \u0648\u062C\u06C1 \u0633\u06D2 \u0631\u0648\u06A9\u06CC \u06AF\u0626\u06CC\u06BA\u06D4`;
        break;
      }
      case "compare_group_options": {
        const topN = Math.min(Math.max(Number(rawArgs.topN) || 2, 1), 5);
        const topPlans = currentSnapshot.eligibleOffers.slice(0, topN);
        resultPayload = {
          eligibleCount: currentSnapshot.eligibleOffers.length,
          rejectedCount: currentSnapshot.rejectedOffers.length,
          recommended: currentSnapshot.recommended ? {
            merchant: currentSnapshot.recommended.offer.merchantName,
            offer: currentSnapshot.recommended.offer.name,
            area: currentSnapshot.recommended.offer.area,
            category: currentSnapshot.recommended.offer.category,
            originalTotal: formatPkr(currentSnapshot.recommended.originalTotal),
            discount: formatPkr(currentSnapshot.recommended.discountAmount),
            finalTotal: formatPkr(currentSnapshot.recommended.finalTotal),
            savingsPercent: `${currentSnapshot.recommended.savingsPercent}%`,
            perPersonCost: formatPkr(currentSnapshot.recommended.perPersonCost),
            vegetarianOption: currentSnapshot.recommended.offer.vegetarianOption
          } : null,
          comparedPlans: topPlans.map((e) => ({
            merchant: e.offer.merchantName,
            offer: e.offer.name,
            discount: formatPkr(e.discountAmount),
            finalTotal: formatPkr(e.finalTotal),
            perPersonCost: formatPkr(e.perPersonCost),
            savingsPercent: `${e.savingsPercent}%`
          })),
          sampleRejected: currentSnapshot.rejectedOffers.slice(0, 6).map((r) => ({
            merchant: r.offer.merchantName,
            offer: r.offer.name,
            reasons: r.rejectionReasons.map((x) => `${x.code}: ${x.detailEn}`)
          }))
        };
        titleEn = "Compare top eligible affordable plans";
        titleUr = "\u0628\u06C1\u062A\u0631\u06CC\u0646 \u0627\u06C1\u0644 \u0645\u0646\u0635\u0648\u0628\u0648\u06BA \u06A9\u0627 \u0645\u0648\u0627\u0632\u0646\u06C1 \u06A9\u0631\u06CC\u06BA";
        summaryEn = currentSnapshot.recommended ? `Recommended ${currentSnapshot.recommended.offer.merchantName} (${formatPkr(currentSnapshot.recommended.perPersonCost)}/pp, save ${formatPkr(currentSnapshot.recommended.discountAmount)}).` : "No eligible affordable plan found.";
        summaryUr = currentSnapshot.recommended ? `${currentSnapshot.recommended.offer.merchantNameUr} (${formatPkr(currentSnapshot.recommended.perPersonCost)} \u0641\u06CC \u0641\u0631\u062F\u060C \u0628\u0686\u062A ${formatPkr(currentSnapshot.recommended.discountAmount)}) \u0645\u0646\u062A\u062E\u0628 \u06C1\u0648\u0626\u06CC\u06D4` : "\u06A9\u0648\u0626\u06CC \u0627\u06C1\u0644 \u0622\u0641\u0631 \u062F\u0633\u062A\u06CC\u0627\u0628 \u0646\u06C1\u06CC\u06BA\u06D4";
        break;
      }
      case "replan_group_decision": {
        const replanned = replan_group_decision(baseSnapshot, MOCK_OFFERS);
        comparisonResult = replanned.comparison;
        currentSnapshot = replanned.comparison.after;
        updatedMembers = replanned.updatedMembers;
        updatedExpiredIds = replanned.updatedExpiredIds;
        status = "warning";
        resultPayload = {
          expiredOffer: baseSnapshot.recommended ? `${baseSnapshot.recommended.offer.merchantName} \u2014 ${baseSnapshot.recommended.offer.name}` : "none",
          beforeMemberCount: baseSnapshot.profile.memberCount,
          afterMemberCount: currentSnapshot.profile.memberCount,
          beforeMinBudget: formatPkr(baseSnapshot.profile.minIndividualBudget),
          afterMinBudget: formatPkr(currentSnapshot.profile.minIndividualBudget),
          beforeWinner: baseSnapshot.recommended?.offer.merchantName ?? null,
          beforePerPerson: baseSnapshot.recommended ? formatPkr(baseSnapshot.recommended.perPersonCost) : null,
          beforeDiscount: baseSnapshot.recommended ? formatPkr(baseSnapshot.recommended.discountAmount) : null,
          afterWinner: currentSnapshot.recommended?.offer.merchantName ?? null,
          afterPerPerson: currentSnapshot.recommended ? formatPkr(currentSnapshot.recommended.perPersonCost) : null,
          afterDiscount: currentSnapshot.recommended ? formatPkr(currentSnapshot.recommended.discountAmount) : null,
          newlyRejectedOffers: replanned.comparison.newlyRejectedOffers.map((e) => ({
            merchant: e.offer.merchantName,
            reasons: e.rejectionReasons.map((r) => r.code)
          }))
        };
        titleEn = "Replan after expiry & Usman joining";
        titleUr = "\u0622\u0641\u0631 \u062E\u062A\u0645 \u06C1\u0648\u0646\u06D2 \u0627\u0648\u0631 \u0639\u062B\u0645\u0627\u0646 \u06A9\u06D2 \u0634\u0627\u0645\u0644 \u06C1\u0648\u0646\u06D2 \u06A9\u06D2 \u0628\u0639\u062F \u0631\u06CC \u067E\u0644\u0627\u0646";
        summaryEn = `Expired previous winner, added Usman (Rs 1,000), preserved 5 original profiles. New winner: ${currentSnapshot.recommended?.offer.merchantName ?? "None"}.`;
        summaryUr = `\u067E\u0631\u0627\u0646\u06CC \u0622\u0641\u0631 \u062E\u062A\u0645\u060C \u0639\u062B\u0645\u0627\u0646 (1,000 \u0631\u0648\u067E\u06D2) \u0634\u0627\u0645\u0644\u06D4 \u0646\u0626\u06CC \u062A\u062C\u0648\u06CC\u0632: ${currentSnapshot.recommended?.offer.merchantNameUr ?? "\u06A9\u0648\u0626\u06CC \u0646\u06C1\u06CC\u06BA"}\u06D4`;
        break;
      }
      default: {
        resultPayload = { error: `Unknown tool: ${name}` };
        status = "failed";
        summaryEn = `Unknown tool requested: ${name}`;
        summaryUr = `\u0646\u0627\u0645\u0639\u0644\u0648\u0645 \u0679\u0648\u0644: ${name}`;
      }
    }
    toolSteps.push({
      id: `gemini-step-${seq}`,
      stepNumber: seq++,
      tool: name,
      titleEn,
      titleUr,
      status,
      durationMs: Math.max(15, Date.now() - start),
      input: rawArgs,
      output: resultPayload,
      summaryEn,
      summaryUr,
      source: "gemini_tool_call",
      callId
    });
    return resultPayload;
  };
  const userGoalText = isReplan ? `Trigger replanning now: The previous main recommended offer expired AND a 6th friend Usman joined with PKR 1,000 budget (Fast food, Hayatabad). Keep the other 5 member profiles unchanged including Sara's mandatory vegetarian rule. Call replan_group_decision and then explain the BEFORE vs AFTER changes clearly.` : params.goal && params.goal.length > 0 ? `${params.goal} (Target day: ${targetDay}, Reference date: ${referenceDate}). Execute the tools step by step and recommend the best eligible offer.` : `Run the official BuildSprint 2026 Judge Scenario for the ${params.members.length}-member group planning Saturday dinner and an activity in Peshawar (date: ${referenceDate}). Call get_group_profile, search_eligible_offers, validate_offer, calculate_group_savings, and compare_group_options, then explain your recommendation and key rejections clearly.`;
  const systemInstruction = buildSystemInstruction(params.language, isReplan);
  const conversationHistory = [
    { type: "user_input", content: [{ type: "text", text: userGoalText }] }
  ];
  let finalNarrative = "";
  const maxTurns = 8;
  for (let turn = 0; turn < maxTurns; turn++) {
    const interaction = await createInteractionWithRetry(ai, {
      model: GEMINI_AGENT_MODEL,
      system_instruction: systemInstruction,
      input: conversationHistory,
      tools: GDA_TOOLS,
      generation_config: { thinking_level: "low" },
      store: false
    });
    const returnedSteps = Array.isArray(interaction.steps) ? interaction.steps : [];
    const functionCalls = returnedSteps.filter(
      (step) => step && step.type === "function_call"
    );
    if (functionCalls.length === 0) {
      finalNarrative = typeof interaction.output_text === "string" && interaction.output_text.trim() || summarizeTextFromSteps(returnedSteps);
      break;
    }
    const resultSteps = functionCalls.map(
      (call) => {
        const callId = call.id || `call-${seq}`;
        const name = call.name || "";
        const args = call.arguments && typeof call.arguments === "object" ? call.arguments : {};
        const output = executeTool(name, args, callId);
        return {
          type: "function_result",
          call_id: callId,
          name,
          result: JSON.stringify(output)
        };
      }
    );
    conversationHistory.push(...returnedSteps, ...resultSteps);
  }
  if (isReplan && !comparisonResult) {
    executeTool(
      "replan_group_decision",
      { reason: "Expired main offer + Usman joined with PKR 1,000" },
      `server-enforced-replan-${Date.now()}`
    );
  }
  return {
    mode: "gemini",
    model: GEMINI_AGENT_MODEL,
    language: params.language,
    narrative: finalNarrative || (params.language === "ur" ? currentSnapshot.explanation.headlineUr : currentSnapshot.explanation.headlineEn),
    snapshot: currentSnapshot,
    comparison: comparisonResult,
    updatedMembers,
    updatedExpiredIds,
    steps: toolSteps,
    toolCallCount: toolSteps.length,
    executedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// server/validators.ts
var VALID_DAYS = /* @__PURE__ */ new Set([
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
]);
var AREA_SET = new Set(AREAS);
var CATEGORY_SET = new Set(CATEGORIES);
var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function sanitizeText(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}
function validateMembersInput(raw) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) {
    return { ok: false, error: "members must be an array with 1 to 20 entries." };
  }
  const members = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") {
      return { ok: false, error: `members[${i}] must be an object.` };
    }
    const obj = item;
    const id = sanitizeText(obj.id, 64) || `mem-${i + 1}`;
    const name = sanitizeText(obj.name, 60);
    const nameUr = sanitizeText(obj.nameUr, 60) || name;
    const budget = Number(obj.budget);
    const preferredCategory = sanitizeText(obj.preferredCategory, 40);
    const preferredArea = sanitizeText(obj.preferredArea, 40);
    const vegetarianOnly = Boolean(obj.vegetarianOnly);
    const isNew = Boolean(obj.isNew);
    if (!name) {
      return { ok: false, error: `members[${i}].name is required.` };
    }
    if (!Number.isFinite(budget) || budget < 100 || budget > 1e5) {
      return { ok: false, error: `members[${i}].budget must be between 100 and 100000 PKR.` };
    }
    if (!CATEGORY_SET.has(preferredCategory)) {
      return { ok: false, error: `members[${i}].preferredCategory is invalid.` };
    }
    if (!AREA_SET.has(preferredArea)) {
      return { ok: false, error: `members[${i}].preferredArea is invalid.` };
    }
    members.push({
      id,
      name,
      nameUr,
      budget: Math.round(budget),
      preferredCategory,
      preferredArea,
      vegetarianOnly,
      isNew
    });
  }
  return { ok: true, value: members };
}
function validateAgentRequest(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const obj = body;
  const membersCheck = validateMembersInput(obj.members);
  if (!membersCheck.ok) {
    return membersCheck;
  }
  const language = obj.language === "ur" ? "ur" : "en";
  const expiredOfferIds = Array.isArray(obj.expiredOfferIds) ? obj.expiredOfferIds.filter((x) => typeof x === "string").map((x) => x.trim().slice(0, 32)).filter((x) => x.length > 0).slice(0, 50) : [];
  const goal = sanitizeText(obj.goal, 400);
  const rawDay = sanitizeText(obj.targetDay, 20);
  const targetDay = VALID_DAYS.has(rawDay) ? rawDay : "Saturday";
  const rawDate = sanitizeText(obj.referenceDate, 10);
  const referenceDate = DATE_RE.test(rawDate) ? rawDate : "2026-12-26";
  return {
    ok: true,
    value: {
      members: membersCheck.value,
      expiredOfferIds: Array.from(new Set(expiredOfferIds)),
      language,
      goal,
      targetDay,
      referenceDate
    }
  };
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
var PORT = Number(process.env.PORT) || 3e3;
var isProduction = process.env.NODE_ENV === "production";
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
app.get("/api/health", (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const geminiConfigured = Boolean(
    apiKey && apiKey.trim() !== "" && apiKey !== "MY_GEMINI_API_KEY"
  );
  res.json({
    status: "ok",
    service: "group-discussion-agent",
    model: GEMINI_AGENT_MODEL,
    geminiConfigured,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/catalog", (_req, res) => {
  res.json({
    mockDataNotice: "Fictional MOCK DATA only. Not real BOGO Liv promotions.",
    merchantsCount: MOCK_MERCHANTS.length,
    offersCount: MOCK_OFFERS.length,
    merchants: MOCK_MERCHANTS,
    offers: MOCK_OFFERS,
    defaultMembers: INITIAL_MEMBERS
  });
});
app.post("/api/agent/run", async (req, res) => {
  const parsed = validateAgentRequest(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  try {
    const result = await runGeminiAgent({
      ...parsed.value,
      mode: "evaluate"
    });
    res.json(result);
  } catch (err) {
    const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 502;
    const message = err instanceof Error ? err.message : "Unexpected server error calling Gemini agent.";
    res.status(statusCode).json({
      error: message,
      hint: statusCode === 503 ? "Configure GEMINI_API_KEY in Settings > Secrets to enable live Gemini orchestration." : "Check GEMINI_API_KEY validity, quota, and network connectivity."
    });
  }
});
app.post("/api/agent/replan", async (req, res) => {
  const parsed = validateAgentRequest(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  try {
    const result = await runGeminiAgent({
      ...parsed.value,
      mode: "replan"
    });
    res.json(result);
  } catch (err) {
    const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 502;
    const message = err instanceof Error ? err.message : "Unexpected server error during Gemini replan.";
    res.status(statusCode).json({
      error: message,
      hint: statusCode === 503 ? "Configure GEMINI_API_KEY in Settings > Secrets to enable live Gemini orchestration." : "Check GEMINI_API_KEY validity, quota, and network connectivity."
    });
  }
});
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Group Discussion Agent server running on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
