#!/usr/bin/env python3
"""
Kotak811 & UPI Mobile Banking Demo — Python Backend Server
Zero external dependencies (uses Python 3 stdlib: http.server + sqlite3 + json).
Persists balances, transactions, cards, FDs, UPI IDs, and settings in SQLite.
"""

import json
import os
import random
import socket
import sqlite3
from datetime import datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "kotak_demo.db"
PORT = int(os.environ.get("PORT", "8080"))


def get_initial_state() -> dict:
    """Return clean initial mock banking state for the demo."""
    return {
        "mpin": "123456",
        "language": "en",
        "theme": "light",
        "dailyLimit": 100000,
        "spentToday": 6250,
        "autoLockSeconds": 90,
        "user": {
            "name": "Aarav Sharma",
            "initials": "AS",
            "phone": "+91 98204 55192",
            "email": "aarav.sharma@example.com",
            "crn": "538471044",
            "primaryUpi": "aarav.7950@kotakbank",
            "upiIds": [
                "aarav.7950@kotakbank",
                "9820455192@kotak811",
                "aarav811@okkotak",
            ],
            "notifPrefs": {
                "upiAlerts": True,
                "billReminders": True,
                "offers": False,
                "securityAlerts": True,
            },
        },
        "accounts": [
            {
                "id": "acc_sav",
                "name": "Kotak 811 Edge Savings",
                "shortCode": "KOTAK811 X4821",
                "masked": "XXXX XXXX 4821",
                "number": "3846564821",
                "ifsc": "KKBK0000958",
                "branch": "Bandra Kurla Complex, Mumbai",
                "balance": 84650.75,
                "isPrimary": True,
            },
            {
                "id": "acc_salary",
                "name": "Kotak Privy League Account",
                "masked": "XXXX XXXX 9104",
                "number": "7741009104",
                "ifsc": "KKBK0000631",
                "branch": "Nariman Point, Mumbai",
                "balance": 215400.00,
                "isPrimary": False,
            },
        ],
        "contacts": [
            {"id": "c1", "name": "Priya Nair", "phone": "+91 98192 11402", "upi": "priya.nair@kotak", "color": "#003874"},
            {"id": "c2", "name": "Rohan Mehta", "phone": "+91 99201 77831", "upi": "rohan.mehta@okicici", "color": "#ED1C24"},
            {"id": "c3", "name": "Ananya Verma", "phone": "+91 97650 33019", "upi": "ananya.v@ybl", "color": "#0F9D58"},
            {"id": "c4", "name": "Kabir Malhotra", "phone": "+91 98330 90812", "upi": "kabir.m@kotak", "color": "#6D28D9"},
            {"id": "c5", "name": "Sneha Kulkarni", "phone": "+91 98211 45209", "upi": "sneha.k@oksbi", "color": "#D97706"},
            {"id": "c6", "name": "Vikram Joshi", "phone": "+91 98922 61044", "upi": "vikramj@kotak", "color": "#0284C7"},
        ],
        "transactions": [
            {
                "id": "tx_101",
                "title": "Swiggy Instamart",
                "upi": "swiggy@icici",
                "type": "debit",
                "category": "Sent",
                "amount": 648.00,
                "dateGroup": "Today",
                "time": "Today, 07:42 PM",
                "utr": "434291084712",
                "accountId": "acc_sav",
                "note": "Groceries & snacks",
                "status": "SUCCESS",
                "disputed": False,
            },
            {
                "id": "tx_102",
                "title": "Priya Nair",
                "upi": "priya.nair@kotak",
                "type": "credit",
                "category": "Received",
                "amount": 2400.00,
                "dateGroup": "Today",
                "time": "Today, 02:15 PM",
                "utr": "434288761209",
                "accountId": "acc_sav",
                "note": "Dinner split",
                "status": "SUCCESS",
                "disputed": False,
            },
            {
                "id": "tx_103",
                "title": "Adani Electricity Mumbai",
                "upi": "adanielec@billpay",
                "type": "debit",
                "category": "Bills",
                "amount": 1890.00,
                "dateGroup": "Yesterday",
                "time": "Yesterday, 11:10 AM",
                "utr": "434150223411",
                "accountId": "acc_sav",
                "note": "Nov Electricity Bill",
                "status": "SUCCESS",
                "disputed": False,
            },
            {
                "id": "tx_104",
                "title": "Rohan Mehta",
                "upi": "rohan.mehta@okicici",
                "type": "debit",
                "category": "Sent",
                "amount": 1500.00,
                "dateGroup": "Yesterday",
                "time": "Yesterday, 08:30 AM",
                "utr": "434119002388",
                "accountId": "acc_sav",
                "note": "Cab share",
                "status": "SUCCESS",
                "disputed": False,
            },
            {
                "id": "tx_105",
                "title": "TechCorp India Pvt Ltd",
                "upi": "NEFT Salary Credit",
                "type": "credit",
                "category": "Received",
                "amount": 95000.00,
                "dateGroup": "01 Dec 2026",
                "time": "01 Dec, 10:05 AM",
                "utr": "KKBK000991283",
                "accountId": "acc_salary",
                "note": "Monthly Salary",
                "status": "SUCCESS",
                "disputed": False,
            },
            {
                "id": "tx_106",
                "title": "Jio Prepaid Recharge",
                "upi": "jio@paytm",
                "type": "debit",
                "category": "Bills",
                "amount": 299.00,
                "dateGroup": "29 Nov 2026",
                "time": "29 Nov, 06:18 PM",
                "utr": "433918273645",
                "accountId": "acc_sav",
                "note": "28 days 2GB/day",
                "status": "SUCCESS",
                "disputed": False,
            },
        ],
        "requests": [
            {"id": "req_1", "fromName": "Kabir Malhotra", "upi": "kabir.m@kotak", "amount": 850, "note": "Movie tickets", "direction": "incoming", "status": "PENDING", "time": "2 hrs ago"},
            {"id": "req_2", "fromName": "Ananya Verma", "upi": "ananya.v@ybl", "amount": 1200, "note": "Birthday gift pool", "direction": "incoming", "status": "PENDING", "time": "Yesterday"},
            {"id": "req_3", "fromName": "Vikram Joshi", "upi": "vikramj@kotak", "amount": 500, "note": "Coffee & lunch", "direction": "outgoing", "status": "PENDING", "time": "2 days ago"},
        ],
        "cards": [
            {
                "id": "card_cc",
                "kind": "credit",
                "name": "Kotak Zen Signature Credit Card",
                "network": "VISA",
                "masked": "4381  XXXX  XXXX  9042",
                "fullNumber": "4381  5510  8824  9042",
                "expiry": "09/29",
                "cvv": "842",
                "blocked": False,
                "creditLimit": 250000,
                "outstanding": 18420,
                "dueDate": "15 Dec 2026",
                "rewardPoints": 14280,
                "limits": {"online": 150000, "atm": 50000, "contactless": 5000},
                "txs": [
                    {"title": "Amazon India", "time": "05 Dec", "amount": 4299},
                    {"title": "IndiGo Airlines", "time": "02 Dec", "amount": 8650},
                    {"title": "Blue Tokai Coffee", "time": "28 Nov", "amount": 680},
                ],
            },
            {
                "id": "card_dc",
                "kind": "debit",
                "name": "Kotak 811 DreamDifferent Debit Card",
                "network": "RuPay",
                "masked": "6521  XXXX  XXXX  4821",
                "fullNumber": "6521  9004  3312  4821",
                "expiry": "11/30",
                "cvv": "319",
                "blocked": False,
                "creditLimit": 100000,
                "outstanding": 0,
                "dueDate": "",
                "rewardPoints": 2150,
                "limits": {"online": 75000, "atm": 40000, "contactless": 5000},
                "txs": [
                    {"title": "Metro Rail Tap & Pay", "time": "04 Dec", "amount": 60},
                    {"title": "ATM Cash Withdrawal", "time": "26 Nov", "amount": 3000},
                ],
            },
        ],
        "billers": [
            {"id": "b1", "category": "Electricity", "name": "Adani Electricity Mumbai", "consumerNo": "CA-100928371", "dueAmt": 1940, "dueDate": "12 Dec 2026"},
            {"id": "b2", "category": "Broadband", "name": "Airtel Xstream Fiber", "consumerNo": "022-8841290", "dueAmt": 1179, "dueDate": "14 Dec 2026"},
            {"id": "b3", "category": "FASTag", "name": "Kotak FASTag MH02", "consumerNo": "MH02FR8821", "dueAmt": 500, "dueDate": "Low balance"},
            {"id": "b4", "category": "Gas", "name": "Mahanagar Gas Limited", "consumerNo": "MGL-449012", "dueAmt": 620, "dueDate": "18 Dec 2026"},
        ],
        "rechargePlans": [
            {"price": 299, "data": "2 GB/day", "validity": "28 Days", "tag": "Popular", "desc": "Unlimited Calls + 100 SMS/day"},
            {"price": 666, "data": "1.5 GB/day", "validity": "84 Days", "tag": "Best Value", "desc": "Unlimited Calls + JioTV / Airtel Xstream"},
            {"price": 899, "data": "2 GB/day + 20GB", "validity": "90 Days", "tag": "5G Unlimited", "desc": "True 5G Unlimited Data + OTT"},
            {"price": 155, "data": "2 GB Total", "validity": "24 Days", "tag": "Lite", "desc": "Unlimited Voice + 300 SMS"},
        ],
        "fds": [
            {"id": "fd1", "title": "Regular Fixed Deposit", "principal": 100000, "rate": 7.4, "tenureMonths": 15, "maturityDate": "Mar 2028"}
        ],
        "loans": [
            {"id": "ln1", "title": "Personal Loan", "outstanding": 240000, "rate": 10.99, "emi": 11240, "nextDue": "10 Dec 2026"}
        ],
        "offers": [
            {"title": "Flat ₹150 Cashback", "sub": "On your first Kotak FASTag recharge of ₹500+", "bg": "linear-gradient(135deg, #ED1C24, #9E0E14)"},
            {"title": "Zero Fee UPI Lite", "sub": "Instant small-value payments under ₹500", "bg": "linear-gradient(135deg, #003874, #0C5FB8)"},
            {"title": "5% Off Movie Tickets", "sub": "Book via Kotak Zen Credit Card this weekend", "bg": "linear-gradient(135deg, #1E293B, #475569)"},
        ],
        "notifications": [
            {"title": "₹2,400 credited to A/c 4821", "sub": "From Priya Nair via UPI • Today 2:15 PM", "unread": True},
            {"title": "Electricity bill due in 5 days", "sub": "Adani Electricity • ₹1,940 due 12 Dec", "unread": True},
            {"title": "Credit Card statement generated", "sub": "Kotak Zen • ₹18,420 due by 15 Dec", "unread": False},
        ],
    }


def init_db() -> None:
    """Create SQLite store if missing."""
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS app_store (key TEXT PRIMARY KEY, value TEXT NOT NULL)"
        )
        row = conn.execute("SELECT value FROM app_store WHERE key = 'state'").fetchone()
        if not row:
            conn.execute(
                "INSERT INTO app_store (key, value) VALUES ('state', ?)",
                (json.dumps(get_initial_state()),),
            )
        conn.commit()


def load_state() -> dict:
    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute("SELECT value FROM app_store WHERE key = 'state'").fetchone()
        return json.loads(row[0]) if row else get_initial_state()


def save_state(state: dict) -> None:
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO app_store (key, value) VALUES ('state', ?)",
            (json.dumps(state),),
        )
        conn.commit()


class KotakAppHandler(SimpleHTTPRequestHandler):
    """Serves static PWA assets and JSON REST APIs."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def _send_json(self, payload: dict, status: int = 200) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/state":
            state = load_state()
            self._send_json({"ok": True, "state": state})
            return
        if parsed.path == "/api/health":
            self._send_json({"ok": True, "service": "kotak-demo-python"})
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        body = self._read_json()
        state = load_state()

        if parsed.path == "/api/auth/login":
            mpin = str(body.get("mpin", ""))
            biometric = bool(body.get("biometric", False))
            if biometric or mpin == state["mpin"]:
                self._send_json({"ok": True})
            else:
                self._send_json({"ok": False, "error": f"Incorrect MPIN. Demo MPIN is {state['mpin']}"}, 401)
            return

        if parsed.path == "/api/auth/mpin":
            new_mpin = str(body.get("mpin", "")).strip()
            if not (len(new_mpin) == 6 and new_mpin.isdigit()):
                self._send_json({"ok": False, "error": "MPIN must be 6 digits"}, 400)
                return
            state["mpin"] = new_mpin
            save_state(state)
            self._send_json({"ok": True, "mpin": new_mpin})
            return

        if parsed.path == "/api/pay":
            amt = float(body.get("amount", 0) or 0)
            payee = body.get("payee") or {}
            account_id = body.get("accountId", "acc_sav")
            note = str(body.get("note", "")).strip()
            simulate_failure = bool(body.get("simulateFailure", False))

            acc = next((a for a in state["accounts"] if a["id"] == account_id), state["accounts"][0])
            utr = f"4343{random.randint(10000000, 99999999)}"
            time_str = "Today, " + datetime.now().strftime("%I:%M %p")

            if amt <= 0:
                self._send_json({"ok": False, "error": "Amount must be greater than ₹0"}, 400)
                return
            if amt > acc["balance"]:
                self._send_json({"ok": False, "error": f"Insufficient balance in {acc['name']}"}, 400)
                return
            if state["spentToday"] + amt > state["dailyLimit"]:
                self._send_json({"ok": False, "error": "Daily UPI limit exceeded"}, 400)
                return

            if simulate_failure:
                self._send_json({
                    "ok": True,
                    "result": {
                        "success": False,
                        "amount": amt,
                        "payee": payee,
                        "utr": utr,
                        "time": time_str,
                        "reason": "Beneficiary bank server timed out (Demo Error U30). No money was debited.",
                    },
                    "state": state,
                })
                return

            acc["balance"] = round(max(0.0, acc["balance"] - amt), 2)
            state["spentToday"] = round(state["spentToday"] + amt, 2)

            if payee.get("creditCardId"):
                for cc in state["cards"]:
                    if cc["id"] == payee["creditCardId"]:
                        cc["outstanding"] = round(max(0.0, cc["outstanding"] - amt), 2)

            if payee.get("requestId"):
                for req in state["requests"]:
                    if req["id"] == payee["requestId"]:
                        req["status"] = "APPROVED"

            tx = {
                "id": f"tx_{int(datetime.now().timestamp() * 1000)}",
                "title": payee.get("name", "Recipient"),
                "upi": payee.get("upi", "payee@upi"),
                "type": "debit",
                "category": "Bills" if payee.get("billCategory") else "Sent",
                "amount": amt,
                "dateGroup": "Today",
                "time": time_str,
                "utr": utr,
                "accountId": acc["id"],
                "note": note or (f"{payee.get('billCategory')} Payment" if payee.get("billCategory") else "UPI Payment"),
                "status": "SUCCESS",
                "disputed": False,
            }
            state["transactions"].insert(0, tx)
            save_state(state)

            self._send_json({
                "ok": True,
                "result": {
                    "success": True,
                    "amount": amt,
                    "payee": payee,
                    "utr": utr,
                    "time": time_str,
                    "accountName": acc["name"],
                },
                "state": state,
            })
            return

        if parsed.path == "/api/requests":
            upi = str(body.get("upi", "")).strip()
            amt = float(body.get("amount", 0) or 0)
            note = str(body.get("note", "Payment request")).strip() or "Payment request"
            name = upi.split("@")[0].replace(".", " ").replace("_", " ").title()
            state["requests"].insert(0, {
                "id": f"req_{int(datetime.now().timestamp() * 1000)}",
                "fromName": name,
                "upi": upi,
                "amount": amt,
                "note": note,
                "direction": "outgoing",
                "status": "PENDING",
                "time": "Just now",
            })
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/requests/decline":
            req_id = body.get("id")
            for req in state["requests"]:
                if req["id"] == req_id:
                    req["status"] = "DECLINED"
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/tx/dispute":
            tx_id = body.get("id")
            for tx in state["transactions"]:
                if tx["id"] == tx_id:
                    tx["disputed"] = True
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/cards/update":
            idx = int(body.get("idx", 0))
            card = state["cards"][idx]
            if "blocked" in body:
                card["blocked"] = bool(body["blocked"])
            if "limits" in body and isinstance(body["limits"], dict):
                card["limits"].update(body["limits"])
            if body.get("redeemPoints"):
                if card["rewardPoints"] >= 1000:
                    card["rewardPoints"] -= 1000
                    if card["kind"] == "credit":
                        card["outstanding"] = max(0, card["outstanding"] - 250)
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/fd/create":
            amt = float(body.get("amount", 0) or 0)
            months = int(body.get("months", 12) or 12)
            acc = state["accounts"][0]
            if amt > acc["balance"]:
                self._send_json({"ok": False, "error": "Insufficient savings balance"}, 400)
                return
            acc["balance"] = round(acc["balance"] - amt, 2)
            state["fds"].append({
                "id": f"fd_{int(datetime.now().timestamp())}",
                "title": "Instant FD",
                "principal": amt,
                "rate": 7.4,
                "tenureMonths": months,
                "maturityDate": "Auto",
            })
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/profile/update":
            if "primaryUpi" in body:
                upi = str(body["primaryUpi"]).strip()
                if upi not in state["user"]["upiIds"]:
                    state["user"]["upiIds"].append(upi)
                state["user"]["primaryUpi"] = upi
            if "dailyLimit" in body:
                state["dailyLimit"] = int(body["dailyLimit"])
            if "language" in body:
                state["language"] = body["language"]
            if "theme" in body:
                state["theme"] = body["theme"]
            if "upiAlerts" in body:
                state["user"]["notifPrefs"]["upiAlerts"] = bool(body["upiAlerts"])
            if "markNotificationsRead" in body:
                for n in state["notifications"]:
                    n["unread"] = False
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/editor/account":
            u = state["user"]
            acc = state["accounts"][0]
            if "name" in body and str(body["name"]).strip():
                u["name"] = str(body["name"]).strip()
                parts = u["name"].split()
                u["initials"] = "".join(p[0].upper() for p in parts[:2]) or "U"
            if "crn" in body and str(body["crn"]).strip():
                u["crn"] = str(body["crn"]).strip()
            if "accountNumber" in body and str(body["accountNumber"]).strip():
                num = str(body["accountNumber"]).strip()
                acc["number"] = num
                acc["masked"] = f"XXXX XXXX {num[-4:]}"
                acc["shortCode"] = f"KOTAK811 X{num[-4:]}"
            if "ifsc" in body and str(body["ifsc"]).strip():
                acc["ifsc"] = str(body["ifsc"]).strip().upper()
            if "branch" in body and str(body["branch"]).strip():
                acc["branch"] = str(body["branch"]).strip()
            if "upi" in body and str(body["upi"]).strip():
                upi = str(body["upi"]).strip()
                u["primaryUpi"] = upi
                if upi not in u["upiIds"]:
                    u["upiIds"].insert(0, upi)
            if "balance" in body:
                acc["balance"] = round(float(body["balance"] or 0), 2)
            if state.get("cards"):
                cc = state["cards"][0]
                if "cardNumber" in body and str(body["cardNumber"]).strip():
                    cnum = str(body["cardNumber"]).strip()
                    cc["fullNumber"] = cnum
                    digits = "".join(ch for ch in cnum if ch.isdigit())
                    cc["masked"] = f"{digits[:4]}  XXXX  XXXX  {digits[-4:]}" if len(digits) >= 8 else cnum
                if "cardOutstanding" in body:
                    cc["outstanding"] = round(float(body["cardOutstanding"] or 0), 2)
                if len(state["cards"]) > 1 and "debitCardNumber" in body and str(body["debitCardNumber"]).strip():
                    dc = state["cards"][1]
                    dnum = str(body["debitCardNumber"]).strip()
                    dc["fullNumber"] = dnum
                    ddigits = "".join(ch for ch in dnum if ch.isdigit())
                    dc["masked"] = f"{ddigits[:4]}  XXXX  XXXX  {ddigits[-4:]}" if len(ddigits) >= 8 else dnum
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/editor/tx/save":
            tx_id = body.get("id")
            tx_type = "credit" if body.get("type") == "credit" else "debit"
            amt = round(float(body.get("amount", 0) or 0), 2)
            if amt <= 0:
                self._send_json({"ok": False, "error": "Amount must be greater than 0"}, 400)
                return
            payload_tx = {
                "id": tx_id or f"tx_{int(datetime.now().timestamp() * 1000)}",
                "title": str(body.get("title", "Transaction")).strip() or "Transaction",
                "upi": str(body.get("upi", "kotak@upi")).strip() or "kotak@upi",
                "type": tx_type,
                "category": str(body.get("category") or ("Received" if tx_type == "credit" else "Sent")),
                "amount": amt,
                "dateGroup": str(body.get("dateGroup", "Today")).strip() or "Today",
                "time": str(body.get("time", "Today, 12:00 PM")).strip() or "Today, 12:00 PM",
                "utr": str(body.get("utr") or f"S{random.randint(10000000, 99999999)}").strip(),
                "accountId": body.get("accountId", "acc_sav"),
                "note": str(body.get("note", "")).strip(),
                "status": "SUCCESS",
                "disputed": bool(body.get("disputed", False)),
            }
            existing_idx = next((i for i, t in enumerate(state["transactions"]) if t["id"] == tx_id), None)
            if existing_idx is not None:
                state["transactions"][existing_idx] = payload_tx
            else:
                state["transactions"].insert(0, payload_tx)
                if body.get("adjustBalance"):
                    acc = state["accounts"][0]
                    acc["balance"] = round(acc["balance"] + amt if tx_type == "credit" else max(0.0, acc["balance"] - amt), 2)
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/editor/tx/delete":
            tx_id = body.get("id")
            state["transactions"] = [t for t in state["transactions"] if t["id"] != tx_id]
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        if parsed.path == "/api/reset":
            state = get_initial_state()
            save_state(state)
            self._send_json({"ok": True, "state": state})
            return

        self._send_json({"ok": False, "error": "Unknown API endpoint"}, HTTPStatus.NOT_FOUND)

    def log_message(self, fmt: str, *args) -> None:
        # Clean concise request log
        print(f"[kotak-app] {self.address_string()} - {fmt % args}")


def get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def main() -> None:
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), KotakAppHandler)
    lan_ip = get_lan_ip()
    print("=" * 54)
    print("  Kotak811 & UPI Mobile Banking Demo (Python Server)")
    print(f"  Desktop URL : http://localhost:{PORT}")
    print(f"  Phone URL   : http://{lan_ip}:{PORT} (same Wi-Fi)")
    print(f"  SQLite DB   : {DB_PATH}")
    print("  Press Ctrl+C to stop.")
    print("=" * 54)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        server.server_close()


if __name__ == "__main__":
    main()
