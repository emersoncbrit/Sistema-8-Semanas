import assert from "node:assert/strict";
import { slot } from "./server15/time.js";
const sunday = [null, null, null, null, "09:00"];
assert(slot("America/Sao_Paulo", sunday, new Date("2026-12-27T12:00Z")));
assert(!slot("America/Sao_Paulo", sunday, new Date("2026-12-26T12:00Z")));
console.log("Revisão de domingo OK");
