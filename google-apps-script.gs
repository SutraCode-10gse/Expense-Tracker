/**
 * Google Apps Script backend for Daily ₹ Tracker.
 *
 * Setup (one-time, ~3 minutes):
 * 1. Create a new blank Google Sheet.
 * 2. Open Extensions -> Apps Script.
 * 3. Replace any default code with this file and click Save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Click Deploy, authorize access, and copy the Web app URL (ends in /exec).
 * 7. Paste that URL into the Daily ₹ Tracker app under Google Sheet / Sheet tab.
 */

var SHEET_NAME = "Expense Tracker";
var HEADERS = ["ID", "Date", "Time", "Category", "Details", "Amount", "Payment", "TxnID"];

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  } else if (sheet.getLastColumn() < HEADERS.length) {
    // Upgrade existing 6-column sheets cleanly without touching old rows
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
  }
  return sheet;
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var sheet = getOrCreateSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonOutput({ ok: true, rows: [] });
    }
    // getDisplayValues keeps Date as YYYY-MM-DD and Time as HH:MM without timezone shifts
    var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues();
    var rows = [];
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      if (!r[0] && !r[5]) continue;
      rows.push({
        id: String(r[0] || ""),
        date: String(r[1] || ""),
        time: String(r[2] || ""),
        category: String(r[3] || "Other"),
        details: String(r[4] || ""),
        amount: Number(String(r[5] || "0").replace(/[₹,\s]/g, "")) || 0,
        payment: String(r[6] || ""),
        txnId: String(r[7] || "")
      });
    }
    return jsonOutput({ ok: true, rows: rows });
  } catch (err) {
    return jsonOutput({ ok: false, error: err.message });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var body = JSON.parse(e.postData.contents || "{}");
    var action = body.action || "";
    var sheet = getOrCreateSheet();

    if (action === "add" && body.row) {
      var r = body.row;
      // Avoid duplicates if a retried request sends the same ID
      var existingIds = getExistingIds(sheet);
      if (r.id && existingIds[String(r.id)]) {
        return jsonOutput({ ok: true, duplicate: true });
      }
      sheet.appendRow([
        String(r.id || ""),
        String(r.date || ""),
        String(r.time || ""),
        String(r.category || "Other"),
        String(r.details || ""),
        Number(r.amount) || 0,
        String(r.payment || ""),
        String(r.txnId || "")
      ]);
      // Keep date, time, and UPI transaction ID as plain text so Sheets never reformats them
      var rowNum = sheet.getLastRow();
      sheet.getRange(rowNum, 2, 1, 2).setNumberFormat("@");
      sheet.getRange(rowNum, 6).setNumberFormat("0.##");
      sheet.getRange(rowNum, 8).setNumberFormat("@");
      return jsonOutput({ ok: true });
    }

    if (action === "delete" && body.id) {
      var targetId = String(body.id);
      var lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        var ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
        for (var i = ids.length - 1; i >= 0; i--) {
          if (String(ids[i][0]) === targetId) {
            sheet.deleteRow(i + 2);
            return jsonOutput({ ok: true, deleted: true });
          }
        }
      }
      return jsonOutput({ ok: true, deleted: false });
    }

    if (action === "syncAll" && Array.isArray(body.rows)) {
      var idMap = getExistingIds(sheet);
      var toInsert = [];
      for (var j = 0; j < body.rows.length; j++) {
        var row = body.rows[j];
        var rid = String(row.id || "");
        if (!rid || idMap[rid]) continue;
        idMap[rid] = true;
        toInsert.push([
          rid,
          String(row.date || ""),
          String(row.time || ""),
          String(row.category || "Other"),
          String(row.details || ""),
          Number(row.amount) || 0,
          String(row.payment || ""),
          String(row.txnId || "")
        ]);
      }
      if (toInsert.length > 0) {
        var startRow = sheet.getLastRow() + 1;
        var range = sheet.getRange(startRow, 1, toInsert.length, HEADERS.length);
        range.setValues(toInsert);
        sheet.getRange(startRow, 2, toInsert.length, 2).setNumberFormat("@");
        sheet.getRange(startRow, 6, toInsert.length, 1).setNumberFormat("0.##");
        sheet.getRange(startRow, 8, toInsert.length, 1).setNumberFormat("@");
      }
      return jsonOutput({ ok: true, added: toInsert.length });
    }

    return jsonOutput({ ok: false, error: "Unknown action: " + action });
  } catch (err) {
    return jsonOutput({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function getExistingIds(sheet) {
  var map = {};
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return map;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  for (var i = 0; i < ids.length; i++) {
    if (ids[i][0]) map[String(ids[i][0])] = true;
  }
  return map;
}
