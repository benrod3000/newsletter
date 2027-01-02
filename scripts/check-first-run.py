"""Exercise the built SPA with isolated synthetic API responses only."""
import json
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

ws = "11111111-1111-4111-8111-111111111111"
base = "https://preview.test/dashboard"
cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "POST,GET,OPTIONS"}

def check_placement(browser, dashboard, width, lists, published):
    """Use the actual copied values on a synthetic host, never a third-party site."""
    dashboard.context.grant_permissions(["clipboard-read", "clipboard-write"], origin="https://preview.test")
    dashboard.goto("https://preview.test/signup")
    google = dashboard.get_by_role("link", name="Continue with Google", exact=True)
    expect(google).to_be_in_viewport()
    assert google.bounding_box()["y"] < dashboard.locator("input[type=email]").bounding_box()["y"]
    assert dashboard.evaluate("document.documentElement.scrollWidth <= innerWidth")
    dashboard.get_by_role("checkbox", name="I use Squarespace").check()
    google.click()
    expect(dashboard.get_by_text("Simulated provider")).to_be_visible()
    dashboard.goto("https://preview.test/oauth/callback#token=fixture&workspaceId=" + ws +
                   "&email=owner%40example.invalid&role=owner")
    expect(dashboard).to_have_url(base + "/widgets?setup=squarespace")
    create_list = dashboard.get_by_role("button", name="Create “Website signups” list")
    expect(create_list).to_be_visible()
    assert not lists and not published
    create_list.click()
    expect(create_list).to_have_count(0)
    assert len(lists) == 1 and lists[0]["name"] == "Website signups"
    dashboard.get_by_role("button", name="New Form").click()
    dashboard.get_by_placeholder("My Free Guide").fill("Tour signup")
    dashboard.get_by_role("combobox", name="Target List").select_option(label="Website signups")

    def design():
        dashboard.get_by_role("button", name="Next: permission").click()
        join = dashboard.get_by_role("checkbox", name="Also add them")
        if not published:
            expect(join).not_to_be_checked()
            join.check()
        expect(join).to_be_checked()
        dashboard.get_by_role("button", name="Next: design").click()

    design()
    dashboard.get_by_role("button", name="Next: review").click()
    assert not published
    dashboard.get_by_role("button", name="Publish form").click()
    expect(dashboard.get_by_role("button", name="Copy Squarespace URL")).to_be_visible()
    assert len(published) == 1 and published[0]["list_id"] == lists[0]["id"]
    assert published[0]["type"] == "newsletter" and published[0]["subscribe_to_list"] is True
    dashboard.get_by_role("button", name="Copy Squarespace URL").click()
    expect(dashboard.get_by_text("Link copied. Paste it into your Squarespace button.", exact=True)).to_be_visible()
    url = dashboard.evaluate("navigator.clipboard.readText()")
    assert url == "https://newsletter.brod3000.com/w/tour?source=website"
    dashboard.get_by_role("button", name="Copy Code", exact=True).click()
    expect(dashboard.get_by_role("button", name="Copied!", exact=True)).to_be_visible()
    code = dashboard.evaluate("navigator.clipboard.readText()")
    assert f'src="{url}"' in code and "<script>" in code
    assert dashboard.evaluate("document.documentElement.scrollWidth <= innerWidth"), dashboard.evaluate("[innerWidth,document.documentElement.scrollWidth]")

    # Save an edit after copying. Do not regenerate either placement.
    dashboard.get_by_role("button", name="Edit", exact=True).click()
    design()
    dashboard.get_by_label("Headline", exact=True).fill("Second show added")
    dashboard.get_by_role("button", name="Next: review").click()
    dashboard.get_by_role("button", name="Save changes").click()
    expect(dashboard.get_by_role("button", name="Edit", exact=True)).to_be_visible()
    assert len(published) == 1 and published[0]["headline"] == "Second show added"
    print("Fresh workspace through form publication and edit", width, flush=True)

    # The native Button is outside the Code block, even if frames are blocked.
    for mode in ("button", "inline", "stripped", "blocked"):
        ctx = browser.new_context(viewport={"width":width,"height":820}, service_workers="block")
        page = ctx.new_page()
        page.set_default_timeout(9000)
        posts, loads = [], []
        embed = "" if mode == "button" else code
        if mode == "stripped":
            embed = code.split("<script>", 1)[0]
        host = f'<!doctype html><main>{embed}<a href="{url}">Get tour dates</a></main>'

        def intercept(route):
            req = route.request
            u = urlparse(req.url)
            if req.url == "https://placement.test/":
                return route.fulfill(content_type="text/html", body=host)
            if req.url == url:
                framed = req.frame != page.main_frame
                loads.append(framed)
                if framed and mode == "blocked":
                    return route.abort()
                return route.fulfill(path="index.html")
            if u.hostname == "newsletter.brod3000.com" and u.path.startswith("/assets/"):
                asset = Path(u.path[1:]).resolve()
                if asset.is_relative_to(Path("assets").resolve()) and asset.is_file():
                    return route.fulfill(path=asset)
            if u.hostname == "preview-api-unconfigured.invalid":
                if req.method == "OPTIONS":
                    return route.fulfill(status=204, headers=cors)
                if req.method == "POST":
                    posts.append(req.post_data_json)
                widget = published[0]
                return route.fulfill(headers=cors, json=dict(widget=widget, ok=True, email_sent=False))
            return route.abort()

        ctx.route("**/*", intercept)
        try:
            page.goto("https://placement.test/")
            assert loads == ([] if mode == "button" else [True]), loads
            assert not posts
            iframe = page.locator("iframe")
            if mode in ("inline", "stripped"):
                iframe.content_frame.locator("input[type=email]").wait_for()
                if mode == "inline":
                    page.wait_for_function("() => document.querySelector('iframe').style.height !== ''")
                else:
                    assert iframe.evaluate("el => !el.style.height")
            if mode == "inline":
                form = iframe.content_frame
            else:
                link = page.get_by_role("link", name="Get tour dates")
                link.focus()
                page.keyboard.press("Enter")
                page.wait_for_url(url)
                assert loads[-1] is False
                form = page
            email = form.locator("input[type=email]")
            email.wait_for()
            assert form.locator("html").evaluate("el => el.scrollWidth <= el.clientWidth")
            expect(form.get_by_text("Second show added", exact=True)).to_be_visible()
            submit = form.get_by_text(published[0]["button_text"], exact=True)
            submit.click()
            expect(submit).to_be_visible()
            assert not posts
            email.fill("tour@example.invalid")
            submit.click()
            form.get_by_text(published[0]["success_message"], exact=True).wait_for()
            assert len(posts) == 1 and posts[0]["link_source"] == "website"
            assert posts[0]["displayed_subscription"] and not posts[0]["analytics_consent"]
            assert "browser_latitude" not in posts[0]
            print("Placement passed", width, mode, flush=True)
        finally:
            ctx.close()


def check(browser, width, role, rehearsal=None):
    missing_total = False
    rejected_key = False
    page = browser.new_page(viewport={"width":width,"height":820}, service_workers="block")
    page.set_default_timeout(7000)
    auth = {"state":{"workspaceId":ws,"email":"owner@example.invalid","role":role,
                     "workspaceName":"Test","token":"fixture"},"version":0}
    published = []
    if rehearsal != "placement":
        page.add_init_script("localStorage.setItem('auth-storage'," + json.dumps(json.dumps(auth)) + ")")
    drafts, lists, batches = [], [], []
    area = "34.0522,-118.2437,25"
    local = [{"id":f"55555555-5555-4555-8555-{i:012d}","email":f"fan{i}@example.invalid","confirmed":i<386} for i in range(501)]
    click_saves = []
    local_saves = []
    local_id = "99999999-9999-4999-8999-999999999999"
    follow_up = "88888888-8888-4888-8888-888888888888"
    rows, writes, exports, errors = [], [], [], []
    city_queries = []
    review_id = "77777777-7777-4777-8777-777777777777"
    review_path = f"/api/clients/{ws}/campaigns/{review_id}/reconciliation"
    reads = []
    members = {}
    saved_at = []
    timed = rehearsal in ("participant", "discovery")
    milestones = {}
    last_filter = None
    list_filters = {}
    def mark(step):
        if rehearsal in ("discovery", "smoke", "direct") and step not in milestones:
            milestones[step] = time.monotonic()

    def in_radius(params):
        # Fixed ZIP 90012 fixture. The second pair is about 15 miles north.
        raw = params.get("areas", [""])[0]
        prefix = "34.0522,-118.2437,"
        if not raw.startswith(prefix) or not raw[len(prefix):].isdigit():
            return None
        radius = int(raw[len(prefix):])
        if not 1 <= radius <= 100:
            return None
        return local if radius >= 15 else [local[0],local[2]]

    def eligible(matches):
        return sum(row["confirmed"] and not row.get("suppressed",False) for row in matches)

    if rehearsal:
        far, unknown = local[4:6]
        far.update(latitude=45.52, longitude=-122.68, city="Portland")
        unknown.update(latitude=None, longitude=None)
        local = local[:4]
        for row in local:
            row.update(latitude=34.0522, longitude=-118.2437, city="Los Angeles", region="CA")
        for i in (1,3):
            local[i].update(latitude=34.267)
        local[3].update(city="San Fernando")
        la_count = sum(row.get("city") == "Los Angeles" for row in local)
        assert la_count == 3
        local[2].update(confirmed=False)
        local[3].update(suppressed=True, suppressed_reason="unsubscribe")
        rows.extend([*local, far, unknown])
        page.context.route_web_socket("**/*", lambda socket: socket.close())
    page.on("pageerror", lambda exc: errors.append(str(exc)[:140]))

    def handle(route):
        nonlocal last_filter
        req = route.request
        u = urlparse(req.url)
        p = u.path
        if u.hostname == "nominatim.openstreetmap.org" and p == "/search":
            if rehearsal:
                if parse_qs(u.query).get("q") != ["Los Angeles, CA"]:
                    return route.fulfill(headers=cors,json=[])
                mark("City lookup")
            city_queries.append(parse_qs(u.query).get("q"))
            return route.fulfill(headers=cors,json=[{"lat":"34.0522","lon":"-118.2437",
                "address":{"city":"Los Angeles","state":"California","postcode":"90012"}}])
        if rehearsal and u.hostname == "api.zippopotam.us" and p == "/us/90012":
            mark("ZIP lookup")
            return route.fulfill(headers=cors,json={"places":[{"place name":"Los Angeles",
                "state":"California","latitude":"34.0522","longitude":"-118.2437"}]})
        if rehearsal == "placement":
            if u.hostname == "preview.test" and p in ("/signup", "/oauth/callback"):
                return route.fulfill(path="index.html")
            if u.hostname == "preview-api-unconfigured.invalid":
                if p == "/api/auth/oauth/google":
                    return route.fulfill(content_type="text/html", body="<p>Simulated provider</p>")
                widgets = "/api/clients/" + ws + "/widgets"
                if req.method == "GET" and p == widgets:
                    return route.fulfill(headers=cors, json={"widgets":published})
                if req.method == "POST" and p == widgets:
                    published.append(dict(req.post_data_json, id="tour", is_active=True))
                    return route.fulfill(status=201, headers=cors, json={"widget":published[-1]})
                if req.method == "PATCH" and p == widgets + "/tour":
                    published[0].update(req.post_data_json)
                    return route.fulfill(headers=cors, json={"widget":published[0]})
                if req.method == "GET" and p.endswith("/subscriber-lists"):
                    return route.fulfill(headers=cors, json={"lists":lists})
        if u.hostname == "preview.test":
            if p in ("/audience-discovery.html", "/audience-discovery.css",
                     "/audience-discovery.js", "/audience-discovery-core.js"):
                return route.fulfill(path=p[1:])
            if p.startswith("/assets/") and Path(p[1:]).resolve().is_relative_to(Path("assets").resolve()) and Path(p[1:]).is_file():
                return route.fulfill(path=p[1:])
            if p.startswith("/dashboard") or p in ("/docs", "/demo", "/docs/changelog", "/docs/quickstart", "/docs/faq"):
                return route.fulfill(path="index.html")
        if u.hostname != "preview-api-unconfigured.invalid":
            return route.abort()
        if req.method == "OPTIONS":
            return route.fulfill(status=204,headers={**cors, "Access-Control-Allow-Methods":"POST,GET,PATCH,OPTIONS"})
        data = {"data":{}, "campaigns":[], "lists":[], "filters":[], "users":[], "logs":[]}
        search = parse_qs(u.query).get("search", [""])[0]
        if rehearsal == "delivery":
            if req.method != "GET":
                writes.append((req.method,p))
                return route.abort()
            if p.endswith("/reconciliation"):
                reads.append(p)
                if p != review_path:
                    return route.fulfill(status=404,headers=cors,json={})
                result = {"jobId":"job","readOnly":True,"total":1,
                          "candidates":[{"dispatch_started_at":"2026-12-25T01:00:00Z"}]}
                if len(reads)==2:
                    return route.fulfill(status=503,headers=cors,json={"error":"Unavailable"})
                if len(reads)==3:
                    result.update(total=0,candidates=[])
                return route.fulfill(headers=cors,json=result)
        if req.method != "GET":
            if rehearsal and (req.method != "POST" or not (
                p.endswith(("/campaigns", "/subscriber-lists")) or
                any(p.endswith("/subscriber-lists/"+key+"/members") for key in members)
            )):
                return route.abort()
            if p == f"/api/clients/{ws}/subscribers/radius-clicks" and req.method == "POST":
                payload = req.post_data_json
                selection = {"areas":area, "coordinate_source":"all"}
                if payload == selection:
                    return route.fulfill(headers=cors,json={"eligible":386,"matched":12,"broadcasts":3,
                        "as_of":"2027-01-02T12:00:00Z","receipt":local_id+".review"})
                assert payload == {**selection, "save":{"name":"Nearby clicks","receipt":local_id+".review"}}
                local_saves.append(local_id)
                return route.fulfill(status=201,headers=cors,json={"list_id":local_id,"added":12})
            if p.endswith("/click-audience") and req.method == "POST":
                click_saves.append(req.post_data_json)
                return route.fulfill(status=201,headers=cors,json={"list_id":follow_up,"added":6})
            writes.append(p)
            if p.endswith("/campaigns") and req.method == "POST":
                saved_at.append(time.monotonic())
                drafts.append({**req.post_data_json, "id":f"33333333-3333-4333-8333-{len(drafts)+1:012d}",
                               "status":"draft","sent_count":0,"created_at":"2026-12-25T12:00:00Z"})
                return route.fulfill(status=201,headers=cors,json=drafts[-1])
            if p.endswith("/subscriber-lists") and req.method == "POST":
                mark("List creation")
                lists.append({"id":f"44444444-4444-4444-8444-{len(lists)+1:012d}",
                              "workspace_id":ws,"name":req.post_data_json["name"]})
                if rehearsal:
                    members[lists[-1]["id"]] = []
                    list_filters[lists[-1]["id"]] = last_filter
                return route.fulfill(status=201,headers=cors,json=lists[-1])
            if lists and p.endswith("/subscriber-lists/"+lists[-1]["id"]+"/members"):
                ids = req.post_data_json["subscriber_ids"]
                batches.append(ids)
                if rehearsal:
                    members[lists[-1]["id"]].extend(ids)
                    return route.fulfill(headers=cors,json={"ok":True,"added":len(ids)})
                partial = (len(lists)==1 and len(batches)==2) or lists[-1]["name"]=="Incomplete selection"
                if partial:
                    return route.fulfill(status=500,headers=cors,json={
                        "error":"Failed to add members","added":0,"partial":False})
                return route.fulfill(headers=cors,json={"ok":True,"added":len(ids)})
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
        elif p.endswith("/click-audience"):
            data = {"campaign_id":"tour-email","receipt":follow_up+".review","as_of":"2026-12-27T15:00:00Z","events":12,
                    "unlinked_events":1,"linked_ids":8,"matched":6}
        elif p.endswith("/analytics/heatmap"):
            metric = parse_qs(u.query).get("metric", ["open"])[0]
            matrix = [[0]*24 for _ in range(7)]
            matrix[1][9], matrix[1][10], matrix[2][18], matrix[3][18] = 4, 4, 6, 3
            data = {"metric":metric, "totalEvents":17, "bestDay":1, "bestHour":18,
                    "days":[{"day":i,"count":sum(row),"pct":round(sum(row)*100/8)} for i,row in enumerate(matrix)],
                    "hours":[{"hour":i,"count":sum(col),"pct":round(sum(col)*100/9)} for i,col in enumerate(zip(*matrix))],
                    "matrix":[{"day":i,"counts":row,"activeDates":[int(n>0) for n in row]} for i,row in enumerate(matrix)]}
        elif p.endswith("/widgets/analytics"):
            days = int(parse_qs(u.query).get("days",["30"])[0])
            data = {"period":{"days":days},"widgets":[{"id":"tour","impressions":100,"submissions":40,
                "conversionRatePercent":40,"linkSources":{"instagram-story":30,"untagged":10},
                "contactBreakdown":{"instagram-story":{"new":22,"existing":7,"unknown":1},
                    "untagged":{"new":8,"existing":2,"unknown":0}}}]}
        elif p.endswith("/widgets"):
            data = {"widgets":[{"id":"tour","name":"Tour signup","type":"newsletter"}]}
        elif p.endswith("/analytics") and "days" in parse_qs(u.query):
            days = int(parse_qs(u.query)["days"][0])
            data = {"data":{"period":{"days":days},"subscriber_growth":[],"top_campaigns":[{"id":"tour-email","name":"LA presale","sent":100,"open_rate":20,"click_rate":9}],
                "total_subscribers":len(rows),"reachable_email_subscribers":0,"campaigns_sent":0}}
        elif rehearsal and p.endswith("/members") and parse_qs(u.query).get("summary")==["email"]:
            key = p.split("/")[-2]
            selected = [row for row in rows if row["id"] in members[key]]
            data = {"workspace_id":ws,"list_id":key,"total":len(selected),"email_eligible":eligible(selected)}
        elif local_saves and p.endswith("/"+local_id+"/members"):
            data = {"workspace_id":ws,"list_id":local_id,"total":12,"email_eligible":11}
        elif click_saves and p.endswith("/"+follow_up+"/members"):
            data = {"workspace_id":ws,"list_id":follow_up,"total":6,"email_eligible":5}
        elif p.endswith("/subscriber-lists"):
            saved = [{"id":follow_up,"workspace_id":ws,"name":"LA follow-up","click_derived":True}] if click_saves and role == "editor" else []
            if local_saves:
                saved.append({"id":local_id,"workspace_id":ws,"name":"Nearby clicks","click_derived":True})
            data = {"lists":lists + saved + [{"id":"66666666-6666-4666-8666-666666666666","workspace_id":ws,
                                      "name":"Presale clicks","click_derived":True}]}
        elif p.endswith("/campaigns"):
            data = {"campaigns":drafts,"total":len(drafts)}
        elif p.endswith("/analytics"):
            data = {"data":{"total_subscribers":None if missing_total else len(rows),"located_subscribers":0,"reachable_email_subscribers":0,"campaigns_sent":0,
                            "email_messages_sent":0,"new_subscribers":0,"lead_magnet":{"submissions":0}}}
        elif p.endswith("/provider-status"):
            data = {"data":{"configured":False,"key_valid":False if rejected_key else None,"missing_fields":["SendGrid API Key"]}}
        elif p.endswith("/branding"):
            data = {"data":{"email_provider":"sendgrid","sandbox_mode":True}}
        elif p.endswith("/subscribers/export"):
            if rehearsal:
                return route.fulfill(status=400,headers=cors,json={"error":"Export is outside the presale exercise."})
            exports.append(search)
            return route.fulfill(headers=cors,content_type="text/csv",body="email\n"+"".join(
                row["email"]+"\n" for row in rows if search in row["email"]))
        elif p.endswith("/subscribers/geo-summary"):
            data = {"clusters":[], "coverage":{"total":len(rows), "located":0}}
        elif p.endswith("/subscribers"):
            matched = [row for row in rows if search in row["email"]]
            params = parse_qs(u.query)
            if rehearsal:
                last_filter = None
            if rehearsal and "areas" in params:
                subset = in_radius(params)
                if subset is None:
                    return route.fulfill(status=400,headers=cors,json={"error":"Unsupported exercise location."})
                matched = [row for row in subset if search in row["email"]]
                last_filter = params["areas"]
                if params["areas"] == [area]:
                    mark("25-mile contacts request")
            elif params.get("areas")==[area]:
                matched = local
            if rehearsal and params.get("coordinate_source") == ["missing"]:
                matched = [row for row in matched if row["latitude"] is None or row["longitude"] is None]
            offset, limit = int(params.get("offset",["0"])[0]), int(params.get("limit",["1000"])[0])
            data = {"subscribers":matched[offset:offset+limit], "total":len(matched)}
            if "areas" in params and params.get("include_email_reach")==["1"]:
                if rehearsal:
                    data["email_eligible"] = eligible(matched)
                    data["email_exclusions"] = {
                        "suppressed":sum(bool(row.get("suppressed")) for row in matched),
                        "unconfirmed":sum(not row["confirmed"] and not row.get("suppressed") for row in matched),
                        "no_permission":0, "other":0,
                    }
                elif params["areas"] == [area]:
                    data["email_eligible"] = 386
        if p.endswith(("/subscribers", "/subscribers/geo-summary")) and parse_qs(u.query).get("coordinate_source")==["missing"]:
            data["coordinate_source"]="missing"
        if rehearsal:
            params = parse_qs(u.query)
            if p.endswith("/analytics") and not p.endswith("/widgets/analytics"):
                data["data"].update(located_subscribers=5, reachable_email_subscribers=4,
                    new_subscribers=6, previous={"new_subscribers":4}, period={"days":14,"truncated":False},
                    contact_sources={"forms":3,"imports":2,"unknown":1},
                    recent_cities={"labeled":5,"previous_labeled":3,"top":[{"label":"Los Angeles, CA","count":la_count,"previous":2}]})
            elif p.endswith("/subscribers/geo-summary") and params.get("coordinate_source") == ["missing"]:
                data = {"clusters":[], "coverage":{"total":1,"located":0}, "coordinate_source":"missing"}
                if in_radius(params) is not None:
                    data.update(inRange=0, emailEligibleInRange=0)
            elif p.endswith("/subscribers/geo-summary"):
                data = {"clusters":[{"lat":34.0522,"lng":-118.2437,"total":2},
                                    {"lat":34.267,"lng":-118.2437,"total":2},
                                    {"lat":45.52,"lng":-122.68,"total":1}],
                        "coverage":{"total":6,"located":5}}
                subset = in_radius(params)
                if subset is not None:
                    data.update(inRange=len(subset), emailEligibleInRange=eligible(subset))
        return route.fulfill(json=data,headers=cors)

    if rehearsal:
        page.context.route("**/*", handle)
    else:
        page.route("**/*", handle)
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,page.url)
    try:
        if rehearsal == "placement":
            check_placement(browser, page, width, lists, published)
            return
        if rehearsal:
            if rehearsal == "delivery":
                drafts.append({"id":review_id,"title":"Presale under review","subject":"Extra night",
                               "status":"sending","audience":"confirmed","sent_count":1,
                               "delivery_attempt_id":"attempt-one","created_at":"2026-12-25T01:00:00Z"})
                page.goto(base+"/campaigns")
                expect(page.get_by_text("Presale under review",exact=True).filter(visible=True).first).to_be_visible()
                button = page.get_by_role("button",name="Check delivery",exact=True)
                assert not reads
                if role == "viewer":
                    expect(button).to_have_count(0)
                else:
                    button.press("Enter")
                    warning = page.get_by_text("1 attempt needs review",exact=False)
                    expect(warning).to_be_visible()
                    expect(warning).to_contain_text("Don’t resend")
                    expect(warning).to_contain_text("01:00:00 GMT")
                    page.get_by_text("How to verify delivery",exact=True).press("Enter")
                    expect(page.get_by_text("Match the original message",exact=False)).to_be_visible()
                    expect(page.get_by_text("a replacement could give fans two copies",exact=False)).to_be_visible()
                    assert reads == [review_path] and not writes
                    fits()
                    again = page.get_by_role("button",name="Check again",exact=True)
                    again.click()
                    expect(page.get_by_text("Couldn’t verify delivery",exact=False)).to_be_visible()
                    expect(warning).to_have_count(0)
                    again.click()
                    clear = page.get_by_text("No unresolved attempts older than 15 minutes",exact=False)
                    expect(clear).to_be_visible()
                    expect(clear).to_contain_text("Recent sends may still be processing")
                    expect(clear).to_contain_text("can’t confirm receipt")
                fits()
                assert reads == ([] if role=="viewer" else [review_path]*3), reads
                assert not writes and not errors, (writes,errors)
                print("Read-only delivery review passed", role, width)
                return
            if rehearsal in ("discovery","smoke","direct"):
                page.goto(base)
                expect(page.get_by_role("link",name="Manage contacts",exact=True)).to_be_visible()
                fits()
            if rehearsal in ("smoke", "direct"):
                atlas = page.get_by_role("region",name="Audience Atlas")
                if rehearsal == "direct":
                    page.get_by_role("link",name="Explore Audience Atlas",exact=True).click()
                    expect(atlas.get_by_label("Search city, place or ZIP")).to_be_visible()
                    page.goto(base)
                    page.get_by_role("link",name="Review location gaps",exact=True).click()
                    expect(page.get_by_text(unknown["email"],exact=True).first).to_be_visible()
                    for contact in [*local, far]:
                        expect(page.get_by_text(contact["email"],exact=True)).to_have_count(0)
                    fits()
                    page.goto(base)
                    sources = page.get_by_role("region", name="New contact sources")
                    expect(sources.get_by_text("CSV imports", exact=True)).to_be_visible()
                    expect(sources.get_by_text("Unknown", exact=True)).to_be_visible()
                    expect(sources.get_by_role("link")).to_have_attribute("href", "/dashboard/widgets")
                    cities = page.get_by_role("region", name="Cities of new contacts")
                    expect(cities).to_contain_text("2 more than the previous 14 days")
                    expect(cities).to_contain_text("5 of 6 have a city on file")
                    expect(cities.get_by_role("link")).to_contain_text("3 contacts")
                    expect(cities.get_by_role("link")).to_contain_text("2 in the previous 14 days · 1 more")
                    expect(cities).to_contain_text("3 of 4 had a city on file")
                    cities.get_by_role("link",name="Explore in Audience Atlas",exact=False).click()
                    expect(atlas.get_by_label("Search city, place or ZIP")).to_have_value("Los Angeles, CA")
                    expect(atlas.get_by_role("button",name="Search U.S. map")).to_be_visible()
                    assert "Los" not in page.url and not writes and not city_queries
                    fits()
                    atlas.get_by_role("button",name="Search U.S. map").click()
                else:
                    page.get_by_role("link",name="Manage contacts",exact=True).click()
                    atlas.get_by_role("button",name="Audience Atlas").click()
                    atlas.get_by_label("Search city, place or ZIP").fill("90012")
                atlas.get_by_role("button",name="Los Angeles, California 90012").click()
                assert city_queries == ([["Los Angeles, CA"]] if rehearsal == "direct" else [])
                assert eligible(in_radius({"areas":["34.0522,-118.2437,10"]})) == 1
                atlas.get_by_role("button",name="25 mi",exact=True).click()
                expect(atlas.get_by_label("Radius in miles")).to_have_value("25")
                fits()
                expect(atlas.get_by_text("2 matches are ineligible for email", exact=False)).to_be_visible()
                atlas.get_by_role("button",name="Apply to Contacts",exact=True).click()
            elif rehearsal == "participant":
                page.goto(base+"/subscribers?area="+area)
            if rehearsal != "discovery":
                receipt = page.get_by_role("region",name="Audience Receipt")
                for count in ("4", "2"):
                    expect(receipt.get_by_text(count, exact=True)).to_be_visible()
                expect(receipt.get_by_text("Suppressed, including opt-outs")).to_be_visible()
                expect(receipt.get_by_text("Email unconfirmed")).to_be_visible()
                fits()
            if timed:
                input("Read the task, then press Return to start. ")
                start = time.monotonic()
                if saved_at or milestones:
                    raise RuntimeError("Activity before start. Restart the exercise.")
                while not drafts and time.monotonic() - start < 300:
                    page.wait_for_timeout(100)
                for step, stamp in milestones.items():
                    if stamp - start <= 300:
                        print(step, "seconds", round(stamp - start, 1))
                if not drafts or saved_at[0] - start > 300:
                    print("No draft saved within five minutes.")
                    return
                print("First save in seconds", round(saved_at[0] - start, 1))
            else:
                page.get_by_role("button",name="Create list from these",exact=True).click()
                dialog = page.get_by_role("dialog",name="Create list from filter")
                expect(dialog).to_contain_text("4 matching contacts")
                expect(dialog).to_contain_text("2 currently eligible for email")
                dialog.get_by_role("textbox").fill("Second night")
                dialog.get_by_role("button",name="Create list",exact=True).click()
                reach = page.get_by_role("region",name="List email eligibility")
                expect(reach).to_contain_text("2 of 4 list contacts eligible for email")
                fits()
                page.get_by_role("button",name="Write a broadcast",exact=True).click()
                expect(reach).to_contain_text("2 of 4 list contacts eligible for email")
                page.get_by_placeholder("Enter a subject line").fill("Friday presale")
                page.locator(".ProseMirror:visible").fill("Use the code at ten.")
                page.get_by_role("button",name="Save Draft",exact=True).click()
            expect(page.get_by_text("Saved",exact=True)).to_be_visible()
            draft = drafts[0]
            target = draft.get("audience","")
            list_id = target.removeprefix("list:")
            ids = members.get(list_id, [])
            radius_ok = list_filters.get(list_id) == [area]
            correct = target.startswith("list:") and sorted(ids) == sorted(row["id"] for row in local)
            if timed:
                if rehearsal == "discovery":
                    print("Contacts filter before creating the saved list was 25 miles:", radius_ok)
                print("Exact local list saved:", correct)
                print("Check subject, message and explanation before closing the window.")
                page.wait_for_event("close", timeout=0)
                return
            lookup = "City lookup" if rehearsal == "direct" else "ZIP lookup"
            assert set(milestones) == {lookup,"25-mile contacts request","List creation"}
            assert radius_ok, "Saved list missing the 25-mile contacts filter"
            assert correct and len(drafts)==1 and len(writes)==3 and not errors, (writes,errors)
            local[0]["suppressed"] = True
            page.reload()
            page.get_by_role("button",name="Edit",exact=True).first.click()
            expect(reach).to_contain_text("1 of 4 list contacts eligible for email")
            expect(page.locator("#broadcast-audience")).to_have_value(target)
            expect(page.get_by_placeholder("Enter a subject line")).to_have_value("Friday presale")
            expect(page.locator(".ProseMirror:visible")).to_contain_text("Use the code at ten.")
            fits()
            assert len(writes)==3 and not errors, (writes,errors)
            print("Isolated presale draft reopened with exact list", width, rehearsal)
            return
        page.goto(base+"/analytics")
        page.get_by_role("group",name="Email activity type").get_by_role("button",name="Clicks").click()
        expect(page.get_by_text("Tuesday at 6pm · 6 clicks",exact=True)).to_be_visible()
        picker = page.get_by_label("Compare weekdays by hour")
        expect(page.get_by_text("All 6 clicks came on one Tuesday.",exact=True)).to_be_visible()
        page.get_by_role("button",name="Compare 6pm across weekdays",exact=True).click()
        expect(picker).to_have_value("18")
        expect(page.get_by_text("9 clicks · 53% of recorded clicks",exact=True)).to_be_visible()
        fits()
        picker.select_option("")
        page.get_by_role("cell",name="LA presale",exact=True).get_by_role("button").click()
        dialog = page.get_by_role("dialog",name="LA presale")
        expect(dialog).to_be_visible()
        review = dialog.get_by_role("button",name="Review click audience")
        if role in ("owner","editor"):
            review.click()
            expect(dialog.get_by_text("6 of 8 linked contact IDs passed the checks.")).to_be_visible()
            expect(dialog.get_by_text("Repeat clicks on linked IDs").locator("..").locator("dd")).to_have_text("3")
            dialog.get_by_label("New list name").fill("LA follow-up")
            assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
            dialog.get_by_role("button",name="Save 6 to a new list").click()
            expect(dialog.get_by_text("Saved 6 to",exact=False)).to_be_visible()
            assert click_saves == [{"name":"LA follow-up","receipt":follow_up+".review"}]
            if role == "editor":
                dialog.get_by_role("button",name="Write a follow-up").click()
                expect(page.locator("#broadcast-audience")).to_have_value("list:"+follow_up)
                expect(page.locator("#click-list-note")).to_contain_text("Later clicks won’t add anyone")
                expect(page.get_by_role("region",name="List email eligibility")).to_contain_text("5 of 6 list contacts eligible for email")
                assert not drafts and not writes
                fits()
                page.get_by_placeholder("Enter a subject line").fill("Second night presale")
                page.locator(".ProseMirror:visible").fill("Here is the second date.")
                page.get_by_role("button",name="Save Draft",exact=True).click()
                expect(page.get_by_text("Saved",exact=True)).to_be_visible()
                assert len(drafts)==1 and drafts[0]["audience"]=="list:"+follow_up and len(writes)==1 and not errors, (writes,errors)
                print("Click follow-up draft retained the reviewed list",width)
                return
        else:
            expect(review).to_have_count(0)
            assert not click_saves
        dialog.get_by_role("button",name="Close campaign details").click()
        expect(page.get_by_role("link",name="Review form performance")).to_have_attribute("href","/dashboard/widgets?days=14")
        page.get_by_role("link",name="Review form performance").click()
        expect(page.locator("#form-report-days")).to_have_value("14")
        outcomes = page.locator('dl[aria-label="Contact outcomes"]')
        expect(outcomes.get_by_text("30",exact=True)).to_be_visible()
        expect(page.get_by_text("30 of 40 submissions with a recognized link tag")).to_be_visible()
        tip = page.get_by_text("QR code for the merch table", exact=False)
        if role == "owner":
            expect(tip).to_be_visible()
        else:
            expect(tip).to_have_count(0)
        expect(outcomes.get_by_text("9",exact=True)).to_be_visible()
        expect(outcomes.get_by_text("1",exact=True)).to_be_visible()
        page.locator("#form-report-days").select_option("7")
        expect(page.locator("#form-report-days")).to_have_value("7")
        expect(outcomes).to_be_visible()
        fits()
        assert not writes and not errors, errors
        if role == "viewer":
            page.goto(base)
            expect(page.get_by_role("region",name="Audience overview")).to_be_visible()
            expect(page.get_by_role("region",name="Workspace start guide")).to_have_count(0)
            fits()
            page.goto(base+"/subscribers?import=csv")
            expect(page.get_by_placeholder("Search by email or name...")).to_be_visible()
            expect(page.get_by_label("CSV data")).to_have_count(0)
            expect(page.get_by_role("button",name="Export CSV")).to_have_count(0)
            expect(page.get_by_role("button",name="Import CSV",exact=True)).to_have_count(0)
            expect(page.get_by_role("button",name="+ Add Contact",exact=True)).to_have_count(0)
            assert not writes and not exports and not errors, errors
            page.goto(base+"/subscribers?area="+area)
            expect(page.get_by_text("fan0@example.invalid",exact=True).first).to_be_visible()
            expect(page.get_by_role("checkbox",name="Select fan0@example.invalid")).to_have_count(0)
            expect(page.get_by_role("checkbox",name="Select all contacts on this page")).to_have_count(0)
            expect(page.get_by_role("checkbox",name="Only contacts who clicked")).to_have_count(0)
            print("Viewer checks passed",width)
            return
        page.goto("https://preview.test/docs/changelog")
        search_box = page.get_by_role("searchbox", name="Search updates")
        day = page.locator("details").filter(has=page.get_by_role("heading", name="December 27, 2026", exact=True))
        expect(day).to_have_count(1)
        if not day.evaluate("el => el.open"):
            day.locator("summary").click()
        pick_note = page.get_by_role("button", name="Write to the contacts you picked", exact=True)
        example = page.get_by_text("Say you imported 200 contacts", exact=False)
        expect(pick_note).to_have_attribute("aria-expanded", "false")
        expect(example).to_be_hidden()
        pick_note.press("Enter")
        expect(example).to_be_visible()
        expect(pick_note).to_have_attribute("aria-expanded", "true")
        pick_note.press("Space")
        expect(example).to_be_hidden()
        busy_day = day
        busy_day.get_by_role("button", name="Read all updates for this day").click()
        expect(example).to_be_visible()
        expect(busy_day.locator('button[aria-expanded="false"]')).to_have_count(0)
        fits()
        busy_day.get_by_role("button", name="Show headlines only").click()
        expect(example).to_be_hidden()
        search_box.fill("Once all six are saved")
        expect(example).to_be_visible()
        expect(pick_note).to_have_count(0)
        search_box.fill("bandwidth")
        page.get_by_role("combobox",name="Month").select_option(label="September 2026")
        expect(page.get_by_role("heading",name="See how much bandwidth your giveaways are using")).to_be_visible()
        fits()
        page.get_by_role("button",name="Clear filters").click()
        expect(search_box).to_have_value("")
        if not day.evaluate("el => el.open"):
            day.locator("summary").click()
        expect(pick_note).to_have_attribute("aria-expanded", "false")
        expect(page.get_by_role("heading",name="December 26, 2026",exact=True)).to_have_count(1)
        fits()
        page.goto("https://preview.test/docs/quickstart")
        expect(page.get_by_text("LA second night",exact=True).first).to_be_visible()
        fits()
        expect(page.get_by_text("Save 6 to a new list", exact=True)).to_be_visible()
        page.get_by_role("link", name="What if the save is unconfirmed or the count changes?").click()
        page.get_by_text("What does “Save unconfirmed” mean?", exact=True).click()
        expect(page.get_by_text("The list may have saved", exact=False)).to_be_visible()
        fits()
        page.goto("https://preview.test/docs")
        page.get_by_role("link",name="private CSV analyzer").click()
        sample = page.get_by_role("button",name="See an LA sample report")
        expect(sample).to_be_visible()
        requests = []
        def record_request(request):
            requests.append(urlparse(request.url).path)
        page.on("request", record_request)
        sample.click()
        heading = page.locator("#results-title")
        expect(heading).to_have_text("Los Angeles, CA, US appears on 90 of 200 distinct addresses")
        expect(heading).to_be_focused()
        expect(page.locator("#steps")).to_contain_text("40 of 200 distinct addresses")
        expect(page.locator("#row-examples")).to_contain_text("2 and 202")
        fits()
        page.locator("#clear-results").click()
        expect(heading).to_be_empty()
        expect(page.locator("#results")).to_be_hidden()
        page.locator("#csv-file").set_input_files({"name":"synthetic.csv","mimeType":"text/csv",
            "buffer":b"email,city,status\na@example.invalid,Denver,subscribed\nb@example.invalid,Denver,active\nc@example.invalid,Denver,pending\na@example.invalid,Denver,unsubscribed"})
        expect(page.locator("#mapping")).to_be_visible()
        expect(page.locator("#results")).to_be_hidden()
        page.get_by_role("button",name="Analyze locally").click()
        expect(heading).to_have_text("Denver appears on 3 of 3 distinct addresses")
        expect(page.locator("#row-examples")).to_contain_text("Keep restrictions in place.")
        expect(page.locator("#row-examples")).to_contain_text("5 and 2")
        expect(page.locator("#steps")).to_contain_text("3 of 3 distinct addresses")
        fits()
        assert "a@example.invalid" not in page.locator("body").inner_text()
        page.locator("#clear-results").click()
        expect(heading).to_be_empty()
        expect(page.locator("#row-examples")).to_be_empty()
        assert "Denver" not in page.locator("body").inner_text()
        page.remove_listener("request",record_request)
        assert not requests, requests
        print("Private CSV sample, local file and clear passed",width)
        page.goto("https://preview.test/docs")
        page.get_by_role("link",name="Try the 25-mile example").click()
        expect(page.get_by_text("144 of 200",exact=True)).to_be_visible()
        fits()
        page.get_by_role("button",name="Review this audience").click()
        expect(page.get_by_label("Subject",exact=True)).to_have_value("We added a second night in LA")
        expect(page.get_by_text("144",exact=True)).to_be_visible()
        expect(page.get_by_text("Use code SECONDLA",exact=False)).to_be_visible()
        fits()
        assert not writes and not errors, (writes,errors)
        page.goto("https://preview.test/demo")
        clicked = page.get_by_role("checkbox", name="Only fans who clicked", exact=True)
        summary = page.get_by_role("region", name="Audience Lens").get_by_role("status")
        expect(summary).to_contain_text("144 selected")
        for count in (36, 144, 36):
            clicked.press("Space")
            expect(clicked).to_be_focused()
            expect(summary).to_contain_text(f"{count} selected")
            expect(summary).to_contain_text("144 of 200")
            fits()
        page.get_by_role("button", name="Review this audience").press("Enter")
        expect(page.get_by_role("heading", name="Review before sending")).to_be_focused()
        expect(page.get_by_text("36", exact=True)).to_be_visible()
        expect(page.get_by_role("button", name="Simulate broadcast")).to_be_disabled()
        fits()
        assert not writes and not errors, (writes,errors)
        print("Changelog, quickstart and presale demo passed",width)
        missing_total = True
        page.goto(base)
        expect(page.get_by_role("region",name="Audience overview")).to_be_visible()
        expect(page.get_by_role("region",name="Workspace start guide")).to_have_count(0)
        expect(page.get_by_text("Broadcasts cannot send",exact=True)).to_be_visible()
        missing_total = False
        rejected_key = True
        page.goto(base)
        expect(page.get_by_text("Your provider rejected its API key",exact=True)).to_be_visible()
        rejected_key = False
        drafts.append({"id":"scheduled","status":"scheduled","subject":"LA presale","scheduled_for":"2099-01-01T00:00:00Z"})
        page.goto(base)
        expect(page.get_by_text("1 broadcast scheduled",exact=True)).to_be_visible()
        expect(page.get_by_text("Broadcasts cannot send",exact=True)).to_be_visible()
        drafts.clear()
        page.goto(base)
        guide = page.get_by_role("region",name="Workspace start guide")
        expect(guide).to_be_visible()
        overview = page.get_by_role("region", name="Audience overview")
        shortcuts = page.get_by_text("Start something", exact=True)
        expect(overview).to_have_count(0)
        expect(shortcuts).to_have_count(0)
        expect(guide.get_by_role("link", name="Create capture form")).to_have_attribute("href", "/dashboard/widgets")
        expect(guide.get_by_role("link", name="Explore sample workspace")).to_have_attribute("href", "/demo")
        expect(page.get_by_role("heading",name="Welcome to Veloce")).to_be_visible()
        expect(guide.get_by_role("link", name="Explore sample workspace")).to_be_in_viewport()
        expect(guide.get_by_text("Before your first send",exact=True)).to_be_visible()
        for label in ("Broadcasts cannot send","Last broadcast","Not measured","No recent activity","Nothing to report"):
            expect(page.get_by_text(label,exact=True)).to_have_count(0)
        expect(page).to_have_title("Overview · Veloce")
        if width < 1024:
            page.get_by_role("button", name="Open navigation menu").click()
        nav = page.get_by_role("navigation", name="Dashboard navigation")
        expect(nav.get_by_role("link")).to_have_count(9)
        expect(nav.get_by_role("link", name="Overview")).to_have_attribute("aria-current", "page")
        expect(nav.get_by_role("link", name="Settings")).to_be_in_viewport()
        if width < 1024:
            page.keyboard.press("Escape")
            expect(page.get_by_role("button", name="Open navigation menu")).to_be_focused()
        page.get_by_role("button", name="Search", exact=True).click()
        search = page.get_by_label("Search commands")
        search.fill("Command Center")
        expect(page.get_by_role("dialog").get_by_text("Overview", exact=True)).to_be_visible()
        page.keyboard.press("Escape")
        expect(search).not_to_be_visible()
        expect(guide.get_by_text("Set up email delivery and verify your sender.",exact=False)).to_be_visible()
        fits()
        guide.get_by_role("link",name="Import CSV",exact=True).click()
        csv_box = page.get_by_label("CSV data")
        csv_box.fill("email\nalice@example.invalid")
        page.locator("#import-consent").check()
        csv_box.fill("email,status\n\nalice@example.invalid,unsubscribed\nalice@example.invalid,active")
        expect(page.get_by_text("Compare rows 3 and 4",exact=False)).to_be_visible()
        expect(page.locator("#import-consent")).not_to_be_checked()
        expect(page.locator("#import-consent")).to_be_disabled()
        fits()
        assert not writes
        page.get_by_label("CSV data").fill("email,status,city,region\nalice@example.invalid,confirmed,Los Angeles,CA\nbob@example.invalid,suppressed,Los Angeles,CA\nbroken,invalid,Vista,CA")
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
        summary = page.get_by_role("region", name="Workspace after import")
        cities = page.get_by_role("region", name="Top cities in this CSV")
        expect(cities).to_have_count(0)
        expect(summary).to_have_count(0)
        expect(page.get_by_text("The import didn’t create a list.",exact=False)).to_have_count(0)
        submit.click()
        expect(page.get_by_text("bob@example.invalid",exact=True).first).to_be_visible()
        expect(page.get_by_text("0 / 2", exact=True)).to_be_visible()
        expect(page.get_by_text("The import didn’t create a list.",exact=False)).to_be_visible()
        expect(cities.get_by_role("listitem")).to_have_count(1)
        expect(cities.locator("bdi")).to_have_text("Los Angeles, CA")
        expect(cities.locator("strong")).to_have_text("2")
        expect(summary).to_contain_text("2 contacts on file. 0 eligible for email. 0 with coordinates.")
        expect(summary.get_by_role("link",name="Review missing locations")).to_have_attribute("href","/dashboard/subscribers?coordinate_source=missing")
        fits()
        atlas = page.get_by_role("region", name="Audience Atlas")
        atlas.get_by_role("button", name="Audience Atlas").first.click()
        cities.get_by_role("button", name="Explore Los Angeles, CA in Audience Atlas").click()
        lookup = atlas.get_by_label("Search city, place or ZIP")
        expect(lookup).to_have_value("Los Angeles, CA")
        expect(lookup).to_be_focused()
        page.wait_for_timeout(550)
        assert not city_queries and "Los" not in page.url
        atlas.get_by_role("button", name="Search U.S. map").click()
        atlas.get_by_role("button", name="Los Angeles, California 90012").click()
        assert city_queries == [["Los Angeles, CA"]]
        atlas.get_by_role("button",name="25 mi",exact=True).click()
        expect(atlas.get_by_label("Radius in miles")).to_have_value("25")
        expect(summary).to_be_visible()
        expect(page.get_by_text("bob@example.invalid",exact=True).first).to_be_visible()
        fits()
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
        expect(guide.get_by_role("heading",name="No contacts qualify for email yet.")).to_be_visible()
        expect(guide.get_by_role("link",name="Review eligibility")).to_be_visible()
        expect(guide.get_by_text("Getting started",exact=True)).to_have_count(0)
        expect(overview).to_be_visible()
        expect(shortcuts).to_be_visible()
        fits()
        expect(page.get_by_text("2 contacts are missing coordinates",exact=False)).to_be_visible()
        page.get_by_role("link",name="Review location gaps",exact=True).click()
        expect(page.locator("#coordinate-source")).to_have_value("missing")
        expect(page.get_by_text("alice@example.invalid",exact=True).first).to_be_visible()
        fits()
        page.goto(base)
        guide.get_by_role("link",name="Review sending setup").click()
        heading = page.get_by_role("heading",name="Email delivery",exact=True)
        expect(heading).to_be_in_viewport()
        fits()
        assert len(writes)==2 and not errors, errors
        page.goto(base)
        guide.get_by_role("link",name="Open broadcasts").click()
        page.get_by_role("button",name="New broadcast",exact=True).click()
        subject = page.get_by_placeholder("Enter a subject line")
        subject.fill("Los Angeles dates")
        message = page.locator(".ProseMirror:visible")
        message.fill("The first show is on Friday.")
        expect(page.get_by_text("Unsaved changes",exact=True)).to_be_visible()
        assert len(writes)==2
        page.get_by_role("button",name="Save Draft",exact=True).click()
        expect(page.get_by_text("Saved",exact=True)).to_be_visible()
        assert len(drafts)==1 and drafts[0]["audience"]=="confirmed"
        assert "The first show is on Friday." in drafts[0]["editor_html"]
        fits()
        page.reload()
        page.get_by_role("button",name="Edit",exact=True).first.click()
        expect(subject).to_have_value("Los Angeles dates")
        expect(message).to_contain_text("The first show is on Friday.")
        fits()
        assert len(writes)==3 and writes[-1].endswith("/campaigns") and not errors, (writes,errors)
        print("First broadcast persisted and reopened without sending",width)
        page.goto(base+"/subscribers?area="+area)
        receipt = page.get_by_role("region",name="Audience Receipt")
        expect(receipt.get_by_text("501",exact=True)).to_be_visible()
        expect(receipt.get_by_text("Eligible for email",exact=True)).to_be_visible()
        expect(receipt.get_by_text("386",exact=True)).to_be_visible()
        shortcut = page.get_by_role("button",name="Write a broadcast",exact=True)
        def save_area(name):
            page.get_by_role("button",name="Create list from these",exact=True).click()
            dialog = page.get_by_role("dialog",name="Create list from filter")
            dialog.get_by_role("textbox").fill(name)
            dialog.get_by_role("button",name="Create list",exact=True).click()
        save_area("Partial")
        expect(page.get_by_text("Confirmed 500 of 501",exact=False).first).to_be_visible()
        expect(shortcut).to_have_count(0)
        save_area("Los Angeles 25 miles")
        expect(shortcut).to_be_visible()
        assert [len(batch) for batch in batches]==[500,1,500,1]
        assert batches[2]+batches[3]==[row["id"] for row in local]
        fits()
        shortcut.click()
        audience = page.locator("#broadcast-audience")
        expect(audience).to_have_value("list:"+lists[1]["id"])
        assert len(drafts)==1
        subject.fill("LA early access")
        message.fill("Doors open at seven.")
        fits()
        page.get_by_role("button",name="Save Draft",exact=True).click()
        expect(page.get_by_text("Saved",exact=True)).to_be_visible()
        assert len(drafts)==2 and drafts[-1]["audience"]=="list:"+lists[1]["id"]
        assert len(writes)==10 and not errors, (writes,errors)
        print("Radius list to broadcast passed, including partial batch rejection",width)
        page.goto(base+"/subscribers")
        pick = page.get_by_role("checkbox", name="Select alice@example.invalid", exact=True)
        pick.check()
        def save_selection(name):
            page.get_by_role("button",name="Add to List",exact=True).click()
            fits()
            page.get_by_role("button", name="+ New list from selection", exact=True).click()
            dialog = page.get_by_role("dialog",name="New list from selection")
            dialog.get_by_role("textbox").fill(name)
            dialog.get_by_role("button",name="Create list",exact=True).click()
        save_selection("Incomplete selection")
        expect(page.get_by_text("Confirmed 0 of 1", exact=False).first).to_be_visible()
        expect(shortcut).to_have_count(0)
        expect(pick).to_be_checked()
        save_selection("LA guest list")
        expect(shortcut).to_be_visible()
        assert batches[-2:]==[["a"],["a"]]
        fits()
        shortcut.click()
        expect(audience).to_have_value("list:"+lists[-1]["id"])
        assert len(writes)==14 and len(drafts)==2 and not errors, (writes,errors)
        note = page.locator("#click-list-note")
        expect(note).to_have_count(0)
        audience.select_option(label="Presale clicks")
        expect(note).to_contain_text("Later clicks won’t add anyone")
        expect(audience).to_have_attribute("aria-describedby","click-list-note")
        fits()
        audience.select_option("list:"+lists[-1]["id"])
        expect(note).to_have_count(0)
        assert len(writes)==14 and not errors, (writes,errors)
        print("Handpicked list and click list guidance passed",width)
        # Use the full applied radius, not the current page of contacts.
        page.goto(base+"/subscribers?area="+area)
        receipt.get_by_role("checkbox",name="Only contacts who clicked").check()
        expect(receipt.get_by_text("12 of 386 eligible contacts had a recorded click.")).to_be_visible()
        expect(receipt.get_by_role("button",name="Create list from these")).to_have_count(0)
        receipt.get_by_label("New list name").fill("Nearby clicks")
        fits()
        receipt.get_by_role("button",name="Save 12 to a new list").click()
        receipt.get_by_role("button",name="Write a follow-up").click()
        expect(audience).to_have_value("list:"+local_id)
        expect(note).to_be_visible()
        expect(page.get_by_role("region",name="List email eligibility")).to_contain_text("11 of 12 list contacts eligible for email")
        assert local_saves==[local_id] and len(writes)==14 and len(drafts)==2 and not errors, (writes,errors)
        fits()
        print("Radius click review, protected list and draft selection passed",width)
        print("First-run checks passed",width)
    except Exception:
        if not timed:
            print(width, role, page.url, errors, page.locator("body").inner_text()[:1050])
        raise
    finally:
        page.close()

def check_sign_in_return(browser, width):
    # Exercise the built app without a provider, real account, or external requests.
    page = browser.new_page(viewport={"width":width, "height":820}, service_workers="block")
    page.set_default_timeout(7000)
    origin = "https://preview.test"
    def handle(route):
        u = urlparse(route.request.url)
        if u.hostname == "preview-api-unconfigured.invalid" and u.path == "/api/auth/oauth/google":
            # Use a separate document so Playwright also intercepts the callback
            # navigation instead of following an HTTP redirect outside the fixture.
            return route.fulfill(content_type="text/html", body='<p>Simulated provider</p>')
        if u.hostname != "preview.test" or route.request.method != "GET":
            return route.abort()
        if u.path.startswith("/assets/") and Path(u.path[1:]).is_file():
            return route.fulfill(path=u.path[1:])
        if u.path in ("/oauth/callback", "/login", "/dashboard", "/signup", "/dashboard/widgets"):
            return route.fulfill(path="index.html")
        return route.abort()
    page.route("**/*", handle)
    def session():
        return page.evaluate("localStorage.getItem('auth-storage')")
    callback = origin + "/oauth/callback#"
    fields = "token=fixture&workspaceId=" + ws + "&email=demo%2Btest%40example.invalid"
    try:
        page.goto(origin + "/signup")
        page.get_by_role("checkbox", name="I use Squarespace").check()
        page.get_by_role("link", name="Continue with Google", exact=True).click()
        expect(page.get_by_text("Simulated provider")).to_be_visible()
        page.goto(callback + fields + "&role=owner")
        expect(page).to_have_url(origin + "/dashboard/widgets?setup=squarespace")
        assert page.evaluate("sessionStorage.getItem('veloce:squarespace-setup')") is None
        page.evaluate("localStorage.clear()")
        print("Synthetic Google signup with Squarespace setup passed", width)
        # Start from the actual two plugin paths. No live providers or stores.
        for entry, role, expected in (("/dashboard/widgets", "editor", "/dashboard/widgets"),
                                      ("/signup", "owner", "/dashboard/widgets"),
                                      ("/signup", "viewer", "/dashboard")):
            page.goto(origin + entry + "?setup=wordpress")
            if entry == "/dashboard/widgets":
                expect(page).to_have_url(origin + "/login?setup=wordpress")
            link = "Google" if entry == "/dashboard/widgets" else "Continue with Google"
            page.get_by_role("link", name=link, exact=True).click()
            expect(page.get_by_text("Simulated provider")).to_be_visible()
            page.goto(callback + fields + "&role=" + role)
            expect(page).to_have_url(origin + expected)
            assert page.evaluate("sessionStorage.getItem('veloce:wordpress-setup')") is None
            page.evaluate("localStorage.clear()")
        print("WordPress plugin sign-in, signup and viewer returns passed", width)
        page.goto(callback + fields)
        expect(page).to_have_url(origin + "/login?oauth_error=missing_params")
        expect(page.locator("#login-error")).to_contain_text("Sign-in didn't complete")
        assert not session() or not json.loads(session())["state"].get("token")
        for role in ("owner", "editor", "viewer"):
            page.goto(callback + fields + "&role=" + role)
            expect(page).to_have_url(origin + "/dashboard")
            state = json.loads(session())["state"]
            assert state["workspaceId"] == ws and state["role"] == role
            assert state["email"] == "demo+test@example.invalid"
        prior = session()
        for fragment in (fields, fields + "&role=unknown", fields + "&role=owner&role=viewer",
                         fields + "&role=owner&workspaceId=other", fields + "&role=owner&token=other",
                         fields.replace("token=fixture", "token=%20") + "&role=owner",
                         fields + "&role=owner&email=other%40example.invalid"):
            page.goto(callback + fragment)
            expect(page).to_have_url(origin + "/login?oauth_error=missing_params")
            assert session() == prior
        page.goto(origin + "/login?oauth_error=access_denied")
        expect(page.locator("#login-error")).to_contain_text("Sign-in was cancelled")
        assert session() == prior
        print("Synthetic sign-in roles, incomplete responses, cancellation and session preservation passed", width)
    finally:
        page.close()


def check_startup_retry(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 820}, service_workers="block")
    page.set_default_timeout(7000)
    attempts = []
    def handle(route):
        url = urlparse(route.request.url)
        if url.hostname != "preview.test" or route.request.method != "GET":
            return route.abort()
        if url.path == "/docs/changelog":
            attempts.append(url.query)
            return route.fulfill(path="index.html")
        if url.path.startswith("/assets/") and Path(url.path[1:]).is_file():
            if len(attempts) < 3 and url.path.endswith((".js", ".css")):
                return route.fulfill(status=404, body="Missing asset")
            return route.fulfill(path=url.path[1:])
        return route.abort()
    page.route("**/*", handle)
    try:
        url = "https://preview.test/docs/changelog?example=1#updates"
        page.goto(url)
        retry = page.get_by_role("button", name="Reload page")
        for n in (1, 2):
            expect(retry).to_be_visible()
            assert len(attempts) == n
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            with page.expect_navigation():
                retry.click()
        expect(page.get_by_role("heading", name="Changelog", exact=True)).to_be_visible()
        expect(retry).to_have_count(0)
        assert attempts == ["example=1"] * 3 and page.url == url
        print("Missing entry and stylesheet, repeated manual retry and recovery passed", width)
    finally:
        page.close()

with sync_playwright() as pw:
    if sys.argv[1:] in (["--participant"], ["--discovery"]):
        browser = pw.chromium.launch(executable_path=os.environ["CHROME_BIN"], headless=False)
        try:
            check(browser,1280,"owner",sys.argv[1][2:])
        finally:
            browser.close()
        sys.exit(0)
    browser = pw.chromium.launch(executable_path=os.environ["CHROME_BIN"],args=["--no-sandbox"])
    for width in [375,1280]:
        check(browser,width,"owner","placement")
        check_sign_in_return(browser,width)
        check_startup_retry(browser,width)
        for role in ("owner","editor","viewer"):
            check(browser,width,role,"delivery")
        check(browser,width,"owner","smoke")
        check(browser,width,"owner","direct")
        check(browser,width,"editor")
        check(browser,width,"owner")
        check(browser,width,"viewer")
    browser.close()


# Build a separate fixture outside dist. Never add the mock to the public SPA.
def check_rejoin():
    import subprocess
    import tempfile
    with tempfile.TemporaryDirectory() as out:
        subprocess.run(["node", "--input-type=module", "-e", """
          import { build } from 'vite'
          await build({ configFile:false, root:'scripts/rejoin', esbuild:{jsx:'automatic'},
            build:{outDir:process.argv[1],emptyOutDir:true} })
        """, out], cwd=Path(__file__).resolve().parents[1], check=True)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ["CHROME_BIN"],args=["--no-sandbox"])
            for width in [320,375,1280]:
                page = browser.new_page(viewport={"width":width,"height":800}, service_workers="block")
                page.set_default_timeout(5000)
                errors = []
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                def serve(route):
                    u = urlparse(route.request.url)
                    file = Path(out) / (u.path.lstrip("/") or "index.html")
                    if u.hostname == "rejoin.test" and route.request.method == "GET" and file.is_file() and Path(out) in file.resolve().parents:
                        return route.fulfill(path=str(file))
                    errors.append("unexpected request")
                    route.abort()
                page.route("**/*", serve)
                def start(mode):
                    page.goto("about:blank")
                    page.goto("https://rejoin.test/#" + mode)
                    expect(page.get_by_role("heading")).to_be_visible()
                    assert page.evaluate("window.actions") == []
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                def button(name):
                    return page.get_by_role("button", name=name, exact=True)
                def approve():
                    page.get_by_role("checkbox").check()
                    button("Confirm email subscription").click()
                start("request")
                page.get_by_label("Email address").fill("invalid")
                button("Send confirmation link").click()
                assert page.evaluate("window.actions") == []
                page.get_by_label("Email address").fill("person@example.invalid")
                button("Send confirmation link").click()
                expect(page.get_by_text("Check your inbox")).to_be_visible()
                assert "person@example.invalid" not in page.locator("body").inner_text()
                assert page.evaluate("window.actions") == ["requested"]
                start("review")
                button("Confirm email subscription").click()
                button("Keep me unsubscribed").click()
                expect(page.get_by_text("No changes made")).to_be_visible()
                assert page.evaluate("window.actions") == []
                start("invalid")
                approve()
                button("Request a new link").click()
                expect(page.get_by_label("Email address")).to_have_value("")
                start("error")
                approve()
                expect(page.get_by_role("alert")).to_be_visible()
                start("slow")
                approve()
                expect(button("Please wait…")).to_be_disabled()
                page.locator("form").evaluate("form => form.requestSubmit()")
                assert page.evaluate("window.actions") == [{"accepted":True,"version":"email-rejoin-v1"}]
                page.evaluate("window.finish('confirmed')")
                expect(page.get_by_text("You’re back on the list")).to_be_visible()
                assert not errors, errors
                page.screenshot(path=f"../capture-rejoin-{width}.png", full_page=True)
                print("Isolated rejoin flow passed", width)
                page.close()
            browser.close()


check_rejoin()
