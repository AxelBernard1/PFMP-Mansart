"""Browser regression tests for the public demo. Synthetic data only.
WebKit desktop with mobile emulation is not Safari on a physical iPhone.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
import tempfile

ROOT = Path(__file__).resolve().parents[1] / "preview"
STUDENT = "ÉLÈVE FICTIF 01"

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def scenario(browser, width, height, port):
    origin = f"http://127.0.0.1:{port}"
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=2, is_mobile=True, has_touch=True,
        locale="fr-FR", timezone_id="Europe/Paris",
        reduced_motion="reduce", accept_downloads=True,
        service_workers="block",
    )
    errors, external = [], []
    def route_request(route):
        u = urlsplit(route.request.url)
        if u.scheme in ("data", "blob") or (u.scheme == "http" and u.netloc == f"127.0.0.1:{port}"):
            route.continue_()
        else:
            external.append(u.scheme + "://" + u.netloc)
            route.abort()
    context.route("**/*", route_request)
    page = context.new_page()
    page.set_default_timeout(10000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    def el(id):
        return page.locator("#" + id)
    def tap(id):
        el(id).tap()
    def no_overflow(stage):
        dims = page.evaluate("({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth})")
        assert dims["s"] <= dims["w"] + 2, f"{stage}: horizontal overflow {dims}"
    try:
        page.goto(origin + "/index.html", wait_until="load")
        expect(el("startupDiagnostic")).to_be_hidden()
        expect(el("homeNew")).to_be_visible()
        no_overflow("home")
        # Configure a single class using actual interface controls.
        tap("homeNew")
        expect(el("quickStart")).to_be_visible()
        tap("quickClassConfig")
        expect(el("rosterClassChooser")).to_be_visible()
        page.locator("#rosterClassOptions label").filter(has_text="1C-MAC").locator("input").check()
        tap("rosterApplyClasses")
        expect(el("quickStart")).to_be_visible()
        expect(el("quickMine")).to_have_attribute("aria-pressed", "true")
        expect(el("quickOwnClass")).not_to_have_value("")
        expect(el("quickStudentPicker")).to_be_enabled()
        el("quickStudentPicker").select_option(label=STUDENT)
        expect(el("quickSubmit")).to_be_enabled()
        tap("quickSubmit")
        expect(el("quickStart")).to_be_hidden()
        expect(el("studentTitle")).to_have_text(STUDENT)
        expect(el("modeOverview")).to_have_attribute("aria-pressed", "true")
        assert page.locator("#sections > details[open]").count() == 0
        no_overflow("overview")
        # Open identity, enter synthetic company and verify immediate state.
        page.locator("#sections > details").first.locator("summary").tap()
        company = page.locator('[data-field="company"]')
        company.fill("Entreprise fictive Alpha")
        expect(company).to_have_value("Entreprise fictive Alpha")
        # Exercise the actual view controls.
        tap("modeGuide")
        expect(el("modeGuide")).to_have_attribute("aria-pressed", "true")
        expect(el("guideTitle")).to_be_visible()
        tap("modeOverview")
        expect(el("modeOverview")).to_have_attribute("aria-pressed", "true")
        # Use the review dialog to reach signatures.
        tap("reviewVisit")
        expect(el("reviewDialog")).to_be_visible()
        tap("reviewSign")
        sign = page.locator('[data-sign="sigTutor"]')
        sign.tap()
        expect(el("signatureDialog")).to_be_visible()
        expect(el("signatureSave")).to_be_disabled()
        canvas = el("signatureCanvas")
        canvas.scroll_into_view_if_needed()
        box = canvas.bounding_box()
        assert box and box["width"] > 30 and box["height"] > 30
        # Mouse pointer drawing verifies the browser pointer-event path, not physical touch.
        page.mouse.move(box["x"] + box["width"]*.2, box["y"] + box["height"]*.4)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"]*.65, box["y"] + box["height"]*.6, steps=8)
        page.mouse.up()
        expect(el("signatureSave")).to_be_enabled()
        tap("signatureSave")
        expect(el("signatureDialog")).to_be_hidden()
        expect(el("state-sigTutor")).to_have_text("Signée")
        # Alter the signed content and verify immediate invalidation.
        first = page.locator("#sections > details").first
        if first.get_attribute("open") is None:
            first.locator("summary").tap()
        company.fill("Entreprise fictive Beta")
        expect(el("state-sigTutor")).to_have_text("Non signée")
        # Review and generate a provisional PDF. Check the actual downloaded bytes.
        tap("pdf")
        expect(el("finishDialog")).to_be_visible()
        expect(el("finishDownload")).to_be_visible(timeout=20000)
        expect(el("finishState")).to_contain_text("PDF prêt")
        with page.expect_download() as downloaded:
            tap("finishDownload")
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "synthetic.pdf"
            downloaded.value.save_as(file)
            data = file.read_bytes()
            assert data.startswith(b"%PDF-"), "invalid PDF header"
            assert b"%%EOF" in data[-100:], "invalid PDF end"
            assert "DÉMONSTRATION".encode("latin1").hex().encode() in data.lower(), "missing demo notice"
        tap("finishClose")
        tap("backHome")
        tap("homeRecords")
        expect(el("records")).to_be_visible()
        el("recordSearch").fill("01 eleve")
        expect(el("recordList")).to_contain_text(STUDENT)
        tap("closeRecords")
        tap("concealHome")
        expect(el("privacyDialog")).to_be_visible()
        tap("privacyResume")
        expect(el("privacyDialog")).to_be_hidden()
        # A reload must remove the synthetic records and class selections.
        page.reload(wait_until="load")
        expect(el("startupDiagnostic")).to_be_hidden()
        if el("privacyDialog").is_visible():
            tap("privacyResume")
        expect(el("homeEmpty")).to_be_visible()
        tap("homeRecords")
        expect(el("recordList")).to_contain_text("Aucune visite enregistrée")
        assert not errors, "Browser errors: " + repr(errors)
        assert not external, "Unexpected external requests: " + repr(external)
        print(f"PASS WebKit mobile {width}x{height}: create, review, signature, PDF, search, privacy, reload")
    finally:
        context.close()

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as pw:
            browser = pw.webkit.launch(headless=True)
            try:
                for width, height in ((320, 568), (390, 844)):
                    scenario(browser, width, height, server.server_port)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
