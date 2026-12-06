# gamestation

`danny@gamestation` — the physical machine, not a project. Hardware and desktop
issues that outlive a chat session live here, not in a project note.

## 2026-12-06 — Basilisk V4 Pro pointer vanishes (OPEN, parked)

**Symptom.** Randomly while working (wireless via dongle; wired never tested, rarely
used): the cursor is not drawn anywhere on screen and does not appear to follow the
mouse, yet right-click still opens a context menu. The three side buttons remapped to
F22/F23/F24 keep working. It is not reproducible on demand.

**Why it is not the mouse.** A sensor or wireless failure leaves the cursor image
frozen where it was last drawn; here there is no cursor at all while clicks land.
Kernel side on 2026-12-06: the dongle `1532:00e3` at `1-9` had not re-enumerated
since 09:53 (`input41/42/43` created then, nothing since), no USB resets, no
suspend/resume in a day, and a watcher saw `event4` streaming `EV_REL` and `EV_KEY`
continuously during ordinary use.

**Ruled out**
- Panel "Dodge Windows" (the trigger in KDE bug 521953): no `panelVisibility` key in
  `plasma-org.kde.plasma.desktop-appletsrc`; panel is on the default mode.
- Cursor theme: `breeze_cursors`, size 30, directory present in `/usr/share/icons`.
- USB autosuspend: dongle `power/control=on`, `runtime_status=active`.
- OpenRazer: 3.12.1 daemon healthy apart from one burst at 10:57 (~40 kernel
  `razermouse ... Response doesn't match request` plus `restore_brightness` → `EINVAL`).
  Not correlated with any freeze.
- Firmware: 1.04.00 updater downloaded twice and identical —
  `/mnt/dirt/_incoming/BasiliskV4Pro_00E300E2_FirmwareUpdater_v1.04.00_r1*.exe`,
  7,032,864 bytes, sha256 `3878a17362907cc2d9ca9a23a2e567a9bb4d2abfdd7e3297ea85f56b80b1d187`,
  PE32 .NET Framework 4.8 assembly bundling `dfu1620-hid.dll`. Device reports `v1.2`
  (1.02.00). Never run, and not under Wine/Proton: DFU over HID, no Linux recovery,
  and it cannot fix a cursor the compositor is not drawing.

**Current hypothesis.** KWin 6.6.7 failing to composite the pointer while input keeps
being delivered. Upstream KDE bug 521953 ("cursor remains functional (clicks register)
but is not rendered on screen") is RESOLVED FIXED in Plasma 6.7 by commit `0164cdd`,
*"scene/workspacescene: don't ignore forced software cursor for direct scanout.
Otherwise it can end up being wrongly hidden."* Same version family as this machine.

**Workaround applied, NOT yet tested.** `/etc/environment` gained
`KWIN_DRM_NO_DIRECT_SCANOUT=1` (appended twice, harmless). Backup:
`/etc/environment.bak-2026-12-06`. It only takes effect after a full Plasma logout and
login — KWin reads `/etc/environment` once at session start. Verify with
`systemctl --user show-environment | grep KWIN`.

Pre-existing oddities in the same file, left in place so only one variable changes:
`KWIN_DRM_USE_MODIFIERS=1` (docs: "breaks some display configurations"),
`KWIN_FORCE_SW_CURSOR=0` (debugging var, no-op at 0), and `__GL_MaxFramesAllowed=1`
(caps frames in flight; likely the source of KWin's `client bug: event processing
lagging behind by 21–36ms` messages for `event4`).

**The display layout is the hostile part.** DP-3 2560×1440@120 at scale 1.25 with HDR
enabled, plus HDMI-A-1 1920×1080@60 at scale 1.0, laid out as `2048,72` — a 72px strip
along HDMI's top that no output covers. NVIDIA GTX 1080 Ti, driver 580.196.07,
Plasma/KWin 6.6.7, Wayland, kernel 7.0.0-44.

**Next steps, in order**
1. Log out and in, confirm the variable reached KWin, use normally: do freezes stop?
2. If not, `KWIN_USE_OVERLAYS=0` — 521953 notes overlays being used "even when the
   hardware cursor is not used", which puts the cursor below the scene.
3. If not, turn HDR off on DP-3; then drop `KWIN_DRM_USE_MODIFIERS=1`.
4. For the real fix, check whether Plasma 6.7 is reachable (Backports/PPA) — the fix
   is upstream but not in 6.6.7.
5. Capture evidence before changing anything else: run the watcher below and note the
   clock time of a freeze. If `mv` keeps climbing that minute it is compositing; if it
   flatlines, the device really did stop and the direction changes.

**Recovery while frozen (untested):** press Super twice; `Ctrl+Alt+F3` then
`Ctrl+Alt+F1`; toggle HDR in Display settings.

**Watcher** — killed by logout and by reboot, so rebuild it in `/tmp` when needed. It
counts `EV_REL` (`mv`), `EV_KEY` (`btn`), `EV_SYN` (`key`) per node every 5s, and logs
`NODE LOST` / `NODE BACK` so a disappearing input device cannot be missed.

```python
import os, glob, struct, select, time
FMT='llHHi'; ES=struct.calcsize(FMT)
def find():
    nodes={}
    for p in sorted(glob.glob('/sys/class/input/event*')):
        try: nm=open(p+'/device/name').read().strip()
        except Exception: continue
        if 'Basilisk' not in nm: continue
        try:
            fd=os.open('/dev/input/'+os.path.basename(p), os.O_RDONLY|os.O_NONBLOCK)
            nodes[fd]=os.path.basename(p)
        except Exception as e:
            print(f"{time.strftime('%H:%M:%S')} cannot open {p}: {e}", flush=True)
    return nodes
nodes=find(); counts={}
for n in nodes.values(): counts[n]={'mv':0,'btn':0,'key':0,'ax':0}
print(f"{time.strftime('%H:%M:%S')} START nodes={sorted(nodes.values())}", flush=True)
lastprint=0; lastscan=time.time()
while True:
    fds=list(nodes)
    if not fds:
        time.sleep(1); nodes=find()
        if nodes: print(f"{time.strftime('%H:%M:%S')} NODES RETURNED {sorted(nodes.values())}", flush=True)
        continue
    r,_,_=select.select(fds,[],[],1.0)
    for fd in r:
        try: data=os.read(fd, ES*128)
        except BlockingIOError: continue
        except OSError:
            print(f"{time.strftime('%H:%M:%S')} NODE LOST {nodes[fd]}", flush=True)
            nodes.pop(fd,None); continue
        c=counts.setdefault(nodes[fd],{'mv':0,'btn':0,'key':0,'ax':0})
        for i in range(0,len(data)-ES+1,ES):
            _s,_u,t,code,v=struct.unpack(FMT,data[i:i+ES])
            if t==2: c['mv']+=1
            elif t==1: c['btn']+=1
            elif t==3: c['ax']+=1
            else: c['key']+=1
    now=time.time()
    if now-lastprint>=5:
        lastprint=now
        print(time.strftime('%H:%M:%S'), ' '.join(
            f"{n}[mv{v['mv']} btn{v['btn']} key{v['key']} ax{v['ax']}]"
            for n,v in sorted(counts.items())), flush=True)
    if now-lastscan>10:
        lastscan=now
        if len(nodes)<3:
            for fd,n in find().items():
                if n not in nodes.values():
                    print(f"{time.strftime('%H:%M:%S')} NODE BACK {n}", flush=True)
                    nodes[fd]=n; counts.setdefault(n,{'mv':0,'btn':0,'key':0,'ax':0})
```

Input nodes on this machine: `event4` (interface 1.0, mouse motion + BTN_LEFT/RIGHT),
`event6` (1.1, vendor reports), `event7` (1.2, keyboard — delivers remapped F22/F23/F24).

## 2026-12-06 — tilt wheel acts as left click in War Thunder (cause found, no fix applied)

**Symptom.** Both tilt-wheel directions register as a left click, in War Thunder only.

**Measured** (`/tmp/razer-tilt.log`, raw `hidraw4`/`hidraw5` plus `event4/6/7`, 11:48–12:11):
the tilt emits *only* vendor reports on interface 1.1 (`hidraw4`) —
`05 56 04` … `05 56 02` … `05 56 03`, 28 of them — and the kernel turns none of them
into an input event (the three evdev lines in the same window are the deliberate
BTN_LEFT clicks from the test). So libinput, KWin and gamescope never see the tilt at all.
*(Superseded — the re-measurement at the end of this section, with Turbo on, shows the
Tilt does emit `REL_HWHEEL`; the zero-kernel-event capture caught a Turbo-off state.)*

**Why War Thunder still sees a click.** It is not Wine: Steam launches the *native*
Linux client `linux64/aces` (Dagor engine) inside gamescope
(`~/.local/share/Steam/logs/console-linux.txt` around 11:34:14, `pApplicationName:
WarThunder`, `Executable name: aces`). That binary carries its own raw-HID reader —
strings `hidraw`, `/dev/%s`, `/sys/class/input/%s/device/device/hidraw` and
`[INPUT@%s] skip %04X:%04X '%s': hid_dspad_pc reads it over hidraw` — so it opens the
hidraw node itself and parses the raw report, where report id `0x05` is apparently
read as a button. The empty `compatdata/236390` on `/mnt/fire` is a Proton leftover,
not the runtime.

hidraw node to interface map: `hidraw3` = 1.0 (`event4`), `hidraw4` = 1.1 (`event6`),
`hidraw5` = 1.2 (`event7`), `hidraw6` = a further Razer interface.

**Fixes, best first**
1. *At the mouse* — in Razer Synapse (Web), set Tilt Left / Tilt Right to Unassigned
   (or to a key that is not bound in the game). The mouse then sends nothing on tilt,
   so no app can misread it, and War Thunder keeps its raw mouse input.
2. *At the game* — `~/.config/WarThunder/Saves/13027445/production/machine.blk` (and the
   `Saves/last/...` copy, separate inode) has `debug{ enableRawInput:b=yes }` at line 787.
   Setting `b=no` may make `aces` fall back to ordinary pointer events — untested, and
   it costs raw mouse input in a shooter. Back up the file; the game rewrites it.
3. Not viable: hiding the hidraw nodes. `hidraw4` is the control interface OpenRazer
   uses for lighting/DPI, so permissions cannot separate the game from the daemon.

**Update — Unassigned does stop the click, but there is no button left to bind.**
Tilt set to Unassigned in Synapse Web: the phantom left click is gone and War Thunder
no longer reacts to the tilt at all. That is expected and confirms the cause — the game
never saw a tilt *button*, only the `0x05` vendor report, which it translated into a
click. Unassigning removes the report, so nothing is left for the game to bind.

So the two goals conflict at the device level: the tilt can either stay a report (a
left click to `aces`) or send nothing. To get a usable, bindable input instead, map
Tilt Left / Tilt Right to keys the keyboard does not have — `F13`/`F14` (or `F19`/`F20`)
— since the side buttons already own `F22`–`F24`. War Thunder then receives ordinary
keyboard events it can bind. Side buttons remapped this way arrive on `event7` (1.2),
so a keyed tilt will too; re-capture `hidraw4` to confirm no `05 56 0x` report is still
emitted, otherwise the phantom click may come back alongside the key.

**Side-scroll in browsers is not reproducible from the keyboard.** Horizontal scroll is
the `REL_HWHEEL` axis, and `event4`/`event6` both declare `REL_HWHEEL`,
`REL_HWHEEL_HI_RES` in their capabilities — no key in Linux maps to an axis, so a tilt
remapped to `F13`/`F14` loses browser side-scroll. The cheap substitute is
**Shift+wheel** (Firefox and Chromium turn it into horizontal scroll); the synthetic
route needs a tool that can emit `REL_HWHEEL` over uinput (`ydotool`, `wtype`, `dotool`,
`xdotool` are all absent, and ydotool's wheel is vertical only). Note the open point:
the earlier capture saw the tilt emit only `0x05` reports with zero kernel events, so
which Synapse action produces the side-scroll the user observes is still unconfirmed.

**Confirmed — Synapse's Turbo option is the scroll engine, so fix 1 is dead.**
Clearing Turbo on Tilt Left stops the browser side-scroll as well as the game input:
Turbo off, the left tilt scrolls nothing and War Thunder ignores it; Turbo on, it scrolls
and `aces` reads the `0x05` report as a left click. So the tilt's horizontal scroll *is*
that vendor report — a firmware feature, not an extra layer on top — and the device
cannot both scroll and stay invisible to `aces`. The two coherent setups left:

- **Turbo on** (tilt keeps scrolling as the user wants) and fix War Thunder on the game
  side: `enableRawInput:b=no`. Both `machine.blk` copies are CRLF — preserve that when
  editing, and the game rewrites them on exit, so edit with the game closed and check the
  value after a launch.

  **Applied 2026-12-06** with the game closed: line 787 set to `b=no` in
  `Saves/13027445/production/machine.blk` (inode 9044175) and `Saves/last/production/machine.blk`
  (inode 9044176), CRLF preserved, inodes unchanged. Backups sit beside each file as
  `machine.blk.bak-2026-12-06-rawinput`. *Not yet verified*: the value must still read `no`
  after a launch and exit (the game may rewrite it), and the phantom click must be gone in a
  test flight. If the mouse feels filtered or accelerated, restore the backups and fall back
  to Turbo off + `Shift+wheel`.
- **Turbo off** and live with `Shift+wheel` for side-scroll (user has verified it works
  in Firefox), leaving War Thunder untouched.

**Re-measured 2026-12-06 12:45–12:50 with Turbo on** (`/tmp/razer-wheel2.log`: `hidraw3`,
`hidraw4`, `event4`, `event6`, aggregated to distinct reports so motion cannot bury the
signal). Three findings, and they change the picture:

- The tilt **does** reach the kernel: `event4` carried `REL_HWHEEL=-1` ×9 and
  `REL_HWHEEL=+1` ×11 within the test window. Tilt left/right is an ordinary horizontal
  scroll axis to libinput, KWin and the browser. The earlier "no kernel events" capture
  was the Turbo-off state the user has since identified.
- The vertical wheel never produces a `05 56` report — only `REL_WHEEL` — while the tilt
  always puts `05 56 02`, `05 56 03` or `05 56 04` on `hidraw4`. The device *does*
  distinguish tilt from vertical scroll at the byte level.
- So "recording a macro on tilt registers as scroll up" is Synapse Web's own decoding of
  the `0x05` report (WebHID), not a device mix-up, and the War Thunder click is `aces`
  decoding the same report. Neither is a firmware defect.

**Firmware will not fix it.** The bytes already differ per direction, so there is nothing
for a firmware to disambiguate; what mislabels the tilt is Razer's decoder and Dagor's
parser. The only image available is 1.04.00 (device reports 1.02.00), a .NET DFU tool with
no readable changelog, and no Linux recovery path if a flash fails. Not worth the brick
risk for a macro-recorder label. Practical cost: a macro cannot be recorded on the tilt;
put it on a side button, or map the tilt to a key while recording.

**OpenRazer and the tilt — what it can and cannot do.** Checked `openrazer-driver-3.12.1`
and the installed daemon (3.12.1, pid 2359, `raid: /org/razer/device/UNKNOWN_153200E3_0001`):

- The kernel driver does have a `tilt_hwheel` knob (`razermouse_driver.c:6267`, default `1`
  at `:6776`). With `1` it turns the tilt bits into `REL_HWHEEL ±1` (+ optional 250 ms
  delay / 33 ms repeat via `tilt_repeat`); with `0` into `BTN_BACK` / `BTN_FORWARD`.
- That emulation is a hardcoded PID list inside `razer_raw_event` (Mamba Elite, Naga
  2014/Chroma, Basilisk V2/V3/V3 Pro/35K/Ultimate, Pro Click V2). **0x00E3 is not in it**,
  and `0003:1532:00E3.000E` has no `tilt_hwheel` file in sysfs — so it cannot be set here.
- It is not needed either: the V4 Pro descriptor already declares `05 01 09 38` (Generic
  Desktop / AC Pan), so the dongle reports tilt as a hardware horizontal wheel and the
  stock HID mapping produces the `REL_HWHEEL` measured above. Nothing is synthesized.
- The daemon's bus interfaces cover wheel mode/acceleration/smart-reel
  (`razer.device.scroll`) and scroll-LED lighting only; there has never been a tilt or
  `REL_HWHEEL` method, so the Python client cannot remap it either.
- Consequence: OpenRazer is not a lever for the tilt on this mouse. Grabbing `event4` to
  swallow the HWHEEL would kill the whole pointer, and would not touch the game's phantom
  click anyway — `aces` reads the `05 56` hidraw report, not the evdev axis.
