"""Read-only checks for the static site and files eligible for Git."""
import hashlib
import re
import subprocess
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
# Only these reviewed, static header icons are permitted as SVG files.
HEADER_ICONS = {
    "assets/header-email.svg": "2976334945d3d44aaa7b70c90c6b1a840940bcbac2777e7a0f00cf8e1df0952f",
    "assets/header-menu.svg": "94cba538993e1e946923cd73c283b702e657c09afe9a7f84ca9c305e43d4449e",
    "assets/header-phone.svg": "7b3c09b114194cc47145354b4cfddfd0af59be164d67b0e9e156ffdf04de06ef",
    "assets/header-plate.svg": "cefbf798a1b55a88b4586789f57d0a37a4b0f8534b13e942b18c4e8a180f06d6",
}
FORMS = {
    "contact/index.html": "cf6b6575-79fb-4a8d-8a0c-630f8877762d",
    "morning-read/index.html": "5fd6f777-12f0-4d86-bd74-5f839cb7b521",
}
EMBED = "https://js-na2.hsforms.net/forms/embed/247103073.js"
PRIVATE = re.compile(r"(?i)(?:\.pdf$|content-tracker[^/]*\.html?$|\.env(?:$|\.)|(?:^|/)\.local/|\.pem$|\.key$|stripe_backup|credentials\.json)")
SECRET = re.compile(rb"(?i)(?:[sr]k_(?:live|test)_[a-z0-9]{12,}|gh[pousr]_[a-z0-9]{25,}|AKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:password|access_token|api_key|client_secret)\s*[:=]\s*['\"][^'\"]{8,})")


MENUS = ("family-meal-prep", "weight-loss-meal-prep", "average-joe-meal-prep", "senior-meal-prep")
CHECKOUT = {f"{kind}/{plan}/index.html": (kind, plan) for kind in ("order", "subscribe") for plan in MENUS}
CHECKOUT["order/protein-snack-package/index.html"] = ("order", "protein-snack-package")
OWNER = "owner-calendar.html"


def booking_fields(path):
    if path == OWNER:
        return [
            ("form", dict(method="post", id="access")),
            ("input", dict(type="password", required=None, autocomplete="off", id="auth")),
            ("form", dict(method="post", hidden=None, id="dates")),
            ("input", dict(required=None, type="date")),
        ]
    kind, plan = CHECKOUT[path]
    fields = [("form", {"method": "post", "class": "checkout", "data-plan": plan, "data-kind": kind})]
    for name, auto, typ in [("first", "given-name", "text"), ("last", "family-name", "text"),
                            ("address", "street-address", "text"), ("phone", "tel", "tel"), ("email", "email", "email")]:
        fields.append(("input", dict(name=name, autocomplete=auto, type=typ, maxlength="200", required=None)))
    fields.append(("select", dict(name="date", required=None)))
    if kind == "order":
        fields.append(("input", dict(name="cleanup", type="checkbox")))
    return fields


class Check(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.scripts = []
        self.forms = []
        self.fields = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        assert not any(k.startswith("on") for k in a), self.path
        assert tag not in ("object", "embed", "iframe"), self.path
        if self.path in CHECKOUT or self.path == OWNER:
            assert "formaction" not in a and "action" not in a, self.path
            if tag in ("form", "input", "textarea", "select"):
                assert len(attrs) == len(a), self.path
                self.fields.append((tag, a))
        elif tag in ("form", "input", "textarea"):
            assert self.path in FORMS and "formaction" not in a and "action" not in a, self.path
            if tag == "form":
                assert a.get("method") == "post" and a.get("data-form-id") == FORMS[self.path], self.path
            else:
                assert "required" in a and a.get("type") in (None, "text", "email", "tel", "checkbox"), self.path
                self.fields.append(a["name"])
        if tag == "script" and a.get("type") != "application/ld+json":
            self.scripts.append(a.get("src"))
        if "data-form-id" in a:
            assert a.get("data-region") == "na2" and a.get("data-portal-id") == "247103073", self.path
            self.forms.append(a["data-form-id"])
        for k in ("src", "href", "poster", "action"):
            if k not in a:
                continue
            v = a[k]
            assert urlsplit(v).scheme in ("", "tel", "mailto", "https") and not v.startswith("//"), self.path
            if k != "href":
                assert not urlsplit(v).scheme, self.path
            if not urlsplit(v).scheme and urlsplit(v).path:
                relative = unquote(urlsplit(v).path)
                assert not relative.startswith(("/", "\\")), self.path
                dest = (PUBLIC / self.path).parent.joinpath(relative).resolve()
                assert dest.is_relative_to(PUBLIC.resolve()) and dest.is_file(), (self.path, v)
            assert "stripe.com" not in v, self.path


def main():
    files = subprocess.check_output(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=ROOT)
    for f in files.decode().strip("\0").split("\0"):
        path = ROOT / f
        assert not PRIVATE.search(f), f
        if path.is_file():
            assert not SECRET.search(path.read_bytes()), f
    count = 0
    for path in PUBLIC.rglob("*"):
        assert not path.is_symlink()
        if not path.is_file():
            continue
        name = path.relative_to(PUBLIC).as_posix()
        if name in HEADER_ICONS:
            normalized = path.read_bytes().replace(b"\r\n", b"\n")
            assert hashlib.sha256(normalized).hexdigest() == HEADER_ICONS[name], name
        else:
            assert path.suffix in {".png", ".webp", ".woff2", ".mp4", ".html", ".css", ".js", ".xml"} or name in {"robots.txt", "assets/literata-license", "assets/sans-license", "assets/cormorantgaramond-license", "assets/greatvibes-license"}, name
        data = path.read_bytes()
        assert not data.startswith(b"%PDF") and not SECRET.search(data), name
        if path.suffix == ".html":
            audit = Check(name)
            audit.feed(data.decode("utf8"))
            script = "calendar-owner.js" if name == OWNER else "../" * name.count("/") + "site.js"
            assert audit.scripts == [script], name
            if name in CHECKOUT or name == OWNER:
                assert audit.fields == booking_fields(name), name
            assert audit.forms == ([FORMS[name]] if name in FORMS else []), name
            if name in FORMS:
                expected = ["phone", "message"] if name.startswith("contact/") else ["email_subscription_consent"]
                assert audit.fields == ["firstname", "lastname", "email"] + expected, name
            count += 1
    for path in FORMS:
        assert (PUBLIC / path).exists()
    print("Passed local file, secret-pattern, script and form checks for", count, "pages")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without Python optimization.")
    main()
