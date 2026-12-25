// Text helpers for the views. Everything that reaches HTML goes through esc().
import { parseDate, weekday } from "../lib/dates.js";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function esc(s) {
  if (s == null) return "";
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export const fmtInt = n => Math.round(n).toLocaleString("en-IN");
export const fmtKg = n => `${n.toFixed(1)} kg`;

export function fmtDelta(n) {
  const r = Math.round(n * 10) / 10;
  if (r === 0) return "= 0.0";
  return `${r < 0 ? "▼" : "▲"} ${Math.abs(r).toFixed(1)}`;
}

export function fmtShortDate(key) {
  const { d, m } = parseDate(key);
  return `${d} ${MONTHS[m - 1]}`;
}

export function fmtDay(key) {
  return `${DAYS[weekday(key)]} ${fmtShortDate(key)}`;
}

export const fmtGrade = g => (g ? String(g).replace("-", "−") : "");
