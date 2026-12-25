"""Exercise the built SPA with isolated synthetic API responses only."""
import json
import os
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

ws = "11111111-1111-4111-8111-111111111111"
base = "https://preview.test/dashboard"
cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "POST,GET,OPTIONS"}

def check(browser, width, role):
    page = browser.new_page(viewport={"width":width,"height":820}, service_workers="block")
    page.set_default_timeout(7000)
    auth = {"state":{"workspaceId":ws,"email":"owner@example.invalid","role":role,
                     "workspaceName":"Test","token":"fixture"},"version":0}
    page.add_init_script("localStorage.setItem('auth-storage'," + json.dumps(json.dumps(auth)) + ")")
    rows, writes, exports, errors = [], [], [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)[:140]))

    def handle(route):
        req = route.request
        u = urlparse(req.url)
        p = u.path
        if u.hostname == "preview.test":
            if p.startswith("/assets/") and Path(p[1:]).is_file():
                return route.fulfill(path=p[1:])
            if p.startswith("/dashboard"):
                return route.fulfill(path="index.html")
        if u.hostname != "preview-api-unconfigured.invalid":
            return route.abort()
        if req.method == "OPTIONS":
            return route.fulfill(status=204,headers=cors)
        data = {"data":{}, "campaigns":[], "lists":[], "filters":[], "users":[], "logs":[]}
        search = parse_qs(u.query).get("search", [""])[0]
        if req.method != "GET":
            writes.append(p)
            if not p.endswith("/subscribers/import"):
                return route.abort()
            payload = req.post_data_json
            if payload.get("consent_confirmed") is not False or "broken" in payload["csv"]:
                return route.fulfill(status=400,headers=cors,json={"error":"Unexpected import"})
            if not rows:
                rows.append({"id":"a","email":"alice@example.invalid","confirmed":False})
                return route.fulfill(status=500,headers=cors,json={"processed":1,"error":"Partial import fixture"})
            rows.append({"id":"b","email":"bob@example.invalid","confirmed":False})
            data = {"processed":1,"existing":1}
        elif p.endswith("/analytics"):
            data = {"data":{"total_subscribers":len(rows),"reachable_email_subscribers":0,"campaigns_sent":0}}
        elif p.endswith("/provider-status"):
            data = {"data":{"configured":False,"key_valid":None,"missing_fields":["Sender Email"]}}
        elif p.endswith("/branding"):
            data = {"data":{"email_provider":"sendgrid","sandbox_mode":True}}
        elif p.endswith("/subscribers/export"):
            exports.append(search)
            return route.fulfill(headers=cors,content_type="text/csv",body="email\n"+"".join(
                row["email"]+"\n" for row in rows if search in row["email"]))
        elif p.endswith("/subscribers/geo-summary"):
            data = {"clusters":[], "coverage":{"total":len(rows), "located":0}}
        elif p.endswith("/subscribers"):
            matched = [row for row in rows if search in row["email"]]
            data = {"subscribers":matched, "total":len(matched)}
        return route.fulfill(json=data,headers=cors)

    page.route("**/*", handle)
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,page.url)
    try:
        if role == "viewer":
            page.goto(base+"/subscribers?import=csv")
            expect(page.get_by_placeholder("Search by email or name...")).to_be_visible()
            expect(page.get_by_label("CSV data")).to_have_count(0)
            expect(page.get_by_role("button",name="Export CSV")).to_have_count(0)
            expect(page.get_by_role("button",name="Import CSV",exact=True)).to_have_count(0)
            expect(page.get_by_role("button",name="+ Add Contact",exact=True)).to_have_count(0)
            assert not writes and not exports and not errors, errors
            print("Viewer checks passed",width)
            return
        page.goto(base)
        guide = page.get_by_role("region",name="Workspace start guide")
        expect(guide).to_be_visible()
        expect(guide.get_by_text("Set up email delivery and verify your sender.",exact=False)).to_be_visible()
        fits()
        guide.get_by_role("link",name="Import CSV",exact=True).click()
        page.get_by_label("CSV data").fill("email,status\nalice@example.invalid,confirmed\nbob@example.invalid,suppressed\nbroken,invalid")
        expect(page.locator("#import-consent")).to_be_disabled()
        expect(page.get_by_text("2 unique email addresses",exact=False)).to_be_visible()
        assert not writes
        fits()
        submit = page.get_by_role("button",name="Import Contacts",exact=True)
        page.get_by_role("button", name="Audience Atlas").first.click()
        expect(page.get_by_text("0 / 0", exact=True)).to_be_visible()
        submit.click()
        expect(page.get_by_text("Partial import fixture",exact=False).first).to_be_visible()
        expect(page.get_by_text("alice@example.invalid",exact=True).first).to_be_visible()
        expect(page.get_by_text("0 / 1", exact=True)).to_be_visible()
        submit.click()
        expect(page.get_by_text("bob@example.invalid",exact=True).first).to_be_visible()
        expect(page.get_by_text("0 / 2", exact=True)).to_be_visible()
        assert len(writes)==2
        search = page.get_by_placeholder("Search by email or name...")
        search.fill("alice")
        expect(page.get_by_text("bob@example.invalid",exact=True)).to_have_count(0)
        page.get_by_role("button",name="Export CSV",exact=True).click()
        expect(page.get_by_text("Export filtered contacts",exact=True)).to_be_visible()
        with page.expect_download() as download:
            page.get_by_role("button",name="Export 1",exact=True).click()
        assert exports == ["alice"]
        assert download.value.path().read_text().splitlines() == ["email","alice@example.invalid"]
        fits()
        page.goto(base)
        guide.get_by_role("link",name="Review sending setup").click()
        heading = page.get_by_role("heading",name="Email delivery",exact=True)
        expect(heading).to_be_in_viewport()
        fits()
        assert len(writes)==2 and not errors, errors
        print("First-run checks passed",width)
    except Exception:
        print(width, role, page.url, errors, page.locator("body").inner_text()[:1050])
        raise
    finally:
        page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROME_BIN"],args=["--no-sandbox"])
    for width in [375,1280]:
        check(browser,width,"owner")
        check(browser,width,"viewer")
    browser.close()
