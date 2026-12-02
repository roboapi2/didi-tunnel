#!/usr/bin/env python3
"""Stage the v3.2.10 upstream update in the independent Didi repository."""
import pathlib, re, subprocess

BASE = "66044898f0323a44ddfd8e4cafad4346b18b8127"
UPSTREAM = "9f101b6e8add81a3bcf6b7a154bd363da2691266"
DIDI = "da6da8024b2795dadf174b7cc0c28190e902102d"
ROOT = pathlib.Path.cwd()

def git(*a):
    return subprocess.check_output(["git", *a])

def read(p):
    return (ROOT / p).read_text(encoding="utf-8")

def write(p,s):
    (ROOT / p).write_text(s,encoding="utf-8",newline="\n")

def func(s, signature, body):
    # All selected declarations are top-level and end with an unindented brace.
    start=s.index(signature)
    end=re.search(r"(?m)^\}",s[start:])
    if end is None:
        raise RuntimeError("Function not found: "+signature)
    stop=start+end.end()
    return s[:start]+signature+"\n"+body+"\n}"+s[stop:]

# The repositories are intentionally unrelated. Use the actual shared source
# snapshot as a comparison base; retain Didi-only files and Git history.
git("fetch","--no-tags","https://github.com/pdnczone/hashem-panel.git","main")
git("cat-file","-e",BASE+"^{commit}")
git("cat-file","-e",UPSTREAM+"^{commit}")
paths=git("diff","--name-only","--no-renames","-z",BASE,UPSTREAM).decode().split("\0")
local=set(git("diff","--name-only","--no-renames","-z",BASE,DIDI).decode().split("\0"))
conflicts=sorted(set(paths)&local-{""})
print("Overlapping paths:",conflicts)
# Explicitly reviewed overlap set; fail rather than silently dropping new custom work.
known={"README.md","README.fa.md","hashem.sh","panel/app.js","panel/index.html","panel/license.go","panel/sentinel.go","tests/test_pro_gate.sh"}
if set(conflicts)-known:
    raise RuntimeError("Unreviewed overlapping files: "+repr(set(conflicts)-known))
# Pull exactly the upstream changed files, including binary assets and modes.
# Retain the Didi shell entitlement smoke tests.
for p in paths:
    if not p or p=="tests/test_pro_gate.sh":
        continue
    git("restore","--source="+UPSTREAM,"--staged","--worktree","--",p)

# Reapply existing Community behavior to the upstream implementations. The
# login, CSRF, peer secrets, node relay auth and runtime validations are untouched.
p="panel/license.go"
s=read(p)
s=func(s,"func loadLicenseFromDisk() {","\t// Didi Community does not require activation.")
s=func(s,"func HasFeature(feature string) bool {","\treturn true")
s=func(s,"func hasPro(feature string) bool {","\treturn true")
s=func(s,"func proRequired(w http.ResponseWriter, r *http.Request, feature, what string) bool {","\treturn false")
s=func(s,"func handleLicenseGet(w http.ResponseWriter, r *http.Request) {",'''	writeJSON(w, map[string]any{
		"edition": "community",
		"is_valid": true,
		"customer": "Community",
		"machine_hash": getMachineHash(),
		"expires_at": 0,
		"expires_human": "Always available",
		"days_remaining": -1,
		"features": []string{"*"},
		"pro_features": append([]string{"bagher", "cluster", "sentinel"}, proFeatures...),
	})''')
s=func(s,"func handleLicensePost(w http.ResponseWriter, r *http.Request) {",'''	writeJSON(w, map[string]any{"status": "ok", "edition": "community", "message": "No activation required"})''')
s=func(s,"func cliLicense(args []string) int {",'''	sub := "status"
	if len(args) > 0 { sub = args[0] }
	switch sub {
	case "check":
		if len(args) > 1 { return 0 }
		return 2
	case "status":
		if len(args) > 1 && args[1] == "--text" {
			fmt.Println("Didi Tunnel Community: all features included; no activation required")
		} else {
			rr := &licenseStatusWriter{header: http.Header{}}
			handleLicenseGet(rr, nil)
			fmt.Println(strings.TrimSpace(rr.body.String()))
		}
		return 0
	case "activate", "deactivate", "remove":
		fmt.Println("No activation required")
		return 0
	default:
		fmt.Fprintln(os.Stderr, "Usage: gre-panel license [status|check FEATURE]")
		return 2
	}''')
write(p,s)

p="panel/app.js"
s=read(p)
for sig in ["function isBagherLicensed() {","function isProLicensed(f) {","function isSentinelLicensed() {","function clLicensed() {"]:
    s=func(s,sig,"  return true;")
s=func(s,"async function supTick() {","  // No purchase prompts in Community.")
s=s.replace("Hashem Panel","Didi Tunnel").replace("Hashem Tunnel","Didi Tunnel")
write(p,s)

p="panel/index.html"
s=read(p).replace("Hashem Panel","Didi Tunnel").replace("Hashem Tunnel","Didi Tunnel").replace(">Hashem<",">Didi Tunnel<")
s=s.replace("Restricted to verified Iran servers with a licensed key.","Included in Didi Tunnel Community.").replace("Sentinel license is active","Sentinel is included")
s=s.replace("</head>",'<style>#licenseCard,#supCard,#proModal,#sentinelLicSection,#supSettingsLink,#bhLicWarn,#bagherLicWarn{display:none!important}</style>\n</head>',1)
write(p,s)

p="hashem.sh"
s=read(p)
for sig, body in [
    ("pro_ok() {","    return 0"),
    ("ui_pro() {","    return 0"),
    ("menu_license() {","    ui_page 'Didi Tunnel Community'; echo 'All features included for free.'; ui_pause"),
    ("cli_license() {","    echo 'Didi Tunnel Community: no activation required'; return 0")
]:
    s=func(s,sig,body)
s=s.replace('UI_LIC="Free"','UI_LIC="Community"')
s=re.sub(r'(?m)^.*&& UI_LIC=.*Pro.*\n','',s)
s=s.replace('"HASHEM" "$NC"','"DIDI" "$NC"').replace("License: %b","Edition: %b").replace(" [PRO]","")
s=s.replace("Hashem Web Panel","Didi Tunnel Web Panel").replace("Hashem web panel","Didi Tunnel web panel")
s=re.sub(r'(?m)^([ \t]*)echo -e "[^"\n]*buy a license at [^"\n]*"\s*$',r'\1echo "Didi Tunnel Community: all features included."',s,flags=re.I)
# Keep the release-first behavior; preserve explicit version selection.
# On a build failure never proceed to create/start a service or show success.
s=s.replace('    install_panel >> "$INSTALL_LOG" 2>&1 || {\n        install_panel >> "$INSTALL_LOG" 2>&1 || true\n    }','    if ! install_panel >> "$INSTALL_LOG" 2>&1; then\n        echo "[!] Panel installation failed; see $INSTALL_LOG" >&2\n        return 1\n    fi')
write(p,s)

# Rebrand repository endpoints, including remote node update assets and the Go
# module. Preserve origin notices, licenses, and third-party dependency URLs.
for p in git("ls-files","-z").decode().split("\0"):
    if not p or p in ("NOTICE-ORIGIN.md","LICENSE","tools/didi_sync_v3210.py",".github/workflows/didi-sync-v3210.yml") or not pathlib.Path(p).is_file():
        continue
    if not (p.endswith((".go",".sh",".md",".yml",".yaml",".js",".html",".mod",".py"))):
        continue
    s=read(p)
    new=s.replace("pdnczone/hashem-panel","roboapi2/didi-tunnel").replace("roboapi2/hashem-panel","roboapi2/didi-tunnel")
    if p in ("README.md","README.fa.md"):
        new=new.replace("# Hashem Panel","# Didi Tunnel",1).replace("# پنل هاشم","# دیدی تانل",1)
        new+="\n\nDidi Tunnel is an independently maintained Community derivative of [Hashem Panel](https://github.com/pdnczone/hashem-panel), distributed under AGPL-3.0. All included features are available without activation. See [NOTICE-ORIGIN.md](NOTICE-ORIGIN.md).\n"
    if new!=s:
        write(p,new)

# Exercise the new feature list alongside the existing Community smoke tests.
p="panel/community_test.go"
s=read(p)
if '"customers"' not in s:
    s=s.replace('"pathtest"', '"pathtest", "customers", "autopilot", "telegram_bot"')
write(p,s)
print("Upstream snapshot staged. Review all entitlement-specific test expectations and remaining UI copy before release.")
