import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetIdFrom, fromSerial } from "../js/sheet.js";

test("Sheet links are read, including ones with an account number in them", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789abcd";
  assert.equal(sheetIdFrom(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`), id);
  assert.equal(sheetIdFrom(`https://docs.google.com/spreadsheets/u/1/d/${id}/edit`), id);
  assert.equal(sheetIdFrom("not a link"), "");
});

test("a date number with a time in the afternoon stays on its own day", () => {
  assert.equal(fromSerial(46380), "2026-12-24");
  assert.equal(fromSerial(46380.75), "2026-12-24");
});
