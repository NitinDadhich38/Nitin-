import type { DataClass } from "./types";

export interface IntakeQuestionDef {
  section: string;
  code: string;
  prompt: string;
  cls: DataClass;
  hint?: string;
}

/**
 * The 5-part pre-interview intake from "How PRAN membership is built and run"
 * (pages 7-9) and "The membership system" (M-03).
 *
 * Every question can be skipped, holds no documents and no account numbers,
 * and saves per field so a closed laptop loses nothing.
 */
export const INTAKE_QUESTIONS: IntakeQuestionDef[] = [
  // Part 1: Who you are & how to reach them
  {
    section: "1 · Who you are and how to reach you",
    code: "P1_NAME",
    prompt: "How would you like to be addressed, and does a PA or family office handle things for you (name and role)?",
    cls: "B",
    hint: "For example: Vikram, or my PA Meera handles household logistics.",
  },
  {
    section: "1 · Who you are and how to reach you",
    code: "P1_WHATSAPP",
    prompt: "WhatsApp number and best hours to reach you (and should your PA be on the same thread)?",
    cls: "B",
    hint: "Your named contact uses WhatsApp for conversation; documents go through a secure link later.",
  },
  {
    section: "1 · Who you are and how to reach you",
    code: "P1_REFERRER",
    prompt: "Who referred or invited you?",
    cls: "C",
  },
  {
    section: "1 · Who you are and how to reach you",
    code: "P1_SLOTS",
    prompt: "Two or three 50-minute slots for the Lifestyle Interview (allow 60 minutes if you have private aviation or major events to discuss), and whether you prefer video, phone or in person",
    cls: "B",
  },

  // Part 2: Household & homes
  {
    section: "2 · Household and homes",
    code: "P2_HOUSEHOLD",
    prompt: "Who lives in the household (adults, children, live-in staff), and is the household one home or several?",
    cls: "B",
  },
  {
    section: "2 · Household and homes",
    code: "P2_HOMES",
    prompt: "Homes and other properties (city, rough size in sq ft, owned or rented, months occupied in the year)",
    cls: "B",
    hint: "Include main residence, farmhouse, holiday home, or personal office space you run.",
  },
  {
    section: "2 · Household and homes",
    code: "P2_POWER",
    prompt: "Cooling, heating and power (air conditioners, generator or inverter, solar, cooking gas, pool heating)",
    cls: "B",
  },
  {
    section: "2 · Household and homes",
    code: "P2_BILLS",
    prompt: "Do you have recent electricity and fuel bills to hand for the interview? (Yes or no — do not upload yet)",
    cls: "B",
  },

  // Part 3: Travel and vehicles
  {
    section: "3 · Travel and vehicles",
    code: "P3_VEHICLES",
    prompt: "Vehicles in the house (how many, petrol / diesel / hybrid / electric, driver on staff, rough km per month)",
    cls: "B",
  },
  {
    section: "3 · Travel and vehicles",
    code: "P3_FLIGHTS",
    prompt: "Commercial flights in the year (rough count of short, medium and long flights, cabin mix, who flies on your account)",
    cls: "B",
  },
  {
    section: "3 · Travel and vehicles",
    code: "P3_PRIVATE_AIR",
    prompt: "Private or charter flying (none, now and then, or regularly; roughly how many hours a year)",
    cls: "A",
  },
  {
    section: "3 · Travel and vehicles",
    code: "P3_HOTELS",
    prompt: "Hotel nights in a year, roughly — in India and abroad",
    cls: "C",
  },
  {
    section: "3 · Travel and vehicles",
    code: "P3_MARINE",
    prompt: "Yachts, boats, or anything else with a motor (if any, describe in a line)",
    cls: "B",
  },

  // Part 4: Food, events and the year ahead
  {
    section: "4 · Food, events and the year ahead",
    code: "P4_FOOD",
    prompt: "Food at home and hosting (mostly vegetarian, mixed, or meat and fish often; roughly how many hosted meals)",
    cls: "D",
  },
  {
    section: "4 · Food, events and the year ahead",
    code: "P4_EVENTS",
    prompt: "One event this year you would like covered (wedding, large party, launch — rough date range, guests, city)",
    cls: "C",
  },
  {
    section: "4 · Food, events and the year ahead",
    code: "P4_BOUNDARY",
    prompt: "Personal emissions only, or also questions about a family business? (Default is personal household only)",
    cls: "B",
  },
  {
    section: "4 · Food, events and the year ahead",
    code: "P4_CHANGES",
    prompt: "Anything big that changed this year (a new home, a build, a move, a new aircraft or car)?",
    cls: "C",
  },

  // Part 5: What you want from membership
  {
    section: "5 · What you want from membership",
    code: "P5_WHY",
    prompt: "Why are you joining (personal conviction, family, business or investors, wanting to be sure the number is real)?",
    cls: "D",
  },
  {
    section: "5 · What you want from membership",
    code: "P5_RECOGNITION",
    prompt: "For the register after verification: Private (number only), Public (name and number), or Decide later?",
    cls: "B",
    hint: "Nothing is preselected, and nothing publishes before the March retirement is verified.",
  },
  {
    section: "5 · What you want from membership",
    code: "P5_SWAPS",
    prompt: "Sustainable swaps you already use or want to hear about (aviation, energy, travel, home)",
    cls: "D",
  },
  {
    section: "5 · What you want from membership",
    code: "P5_QUESTION",
    prompt: "One question you want answered on the interview call",
    cls: "D",
  },
];
