# Building, testing and releasing

The APK is built with the SDK tools directly: no Gradle and no Android Studio project.

## Requirements

- Android SDK **build-tools 35.0.0** and **platform 35** (`aapt2`, `d8`, `zipalign`, `apksigner`)
- A JDK 11 or newer (`javac`, `jar`, `keytool`). `build.ps1` uses Android Studio's bundled JBR at
  `C:\Program Files\Android\Android Studio\jbr`; edit `$env:JAVA_HOME` there if yours lives elsewhere
- `adb` to install
- Python 3.11+ and Chrome for the tests

## Build

```powershell
powershell -File android/build.ps1            # release: not debuggable, release key
```

```powershell
powershell -File android/build.ps1 -Debug     # debuggable (chrome://inspect works), debug key
```

```powershell
powershell -File android/build.ps1 -Install   # build, then adb install and start
```

On Linux or macOS use `android/build.sh` (`--debug`, `--install`). It never creates a key.

The output is `android/out/k2.apk`, and the script prints its `sha256`.

What the script does, in order:

1. `aapt2 compile` the resources, then `aapt2 link` against `android.jar` to get `R.java` and an unsigned APK.
2. `javac` the sources (Java 11 target), then `d8 --release --min-api 31` to `classes.dex`.
3. Add `classes.dex` and `assets/` (`k2.html`, fonts) with `jar`. `aapt2 -A` on Windows writes
   backslash paths that never load.
4. `zipalign -p 4`, then `apksigner sign`.

### The release key

The first release build creates `%USERPROFILE%\.android\sprocontrol-release.jks` and
`sprocontrol-release.pass` beside it. **Back both up.** Android only installs an update over an
existing app if it is signed with the same key, and the in-app updater refuses an APK whose
certificate differs from the installed one. Neither file is in the repository.

A debug build can't be installed over a release build, or the other way round, without
uninstalling first (different keys).

## Test

Run the scoped checks for what you changed:

```powershell
python pcm_protocol.py
```

The protocol self-check prints `ok`.

```powershell
python -m http.server 8765
```

Then open `http://localhost:8765/tests/page_test.html`. It runs 43 checks against the page's
protocol layer with frames captured from a K2. To run it headless:

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --virtual-time-budget=60000 --dump-dom http://localhost:8765/tests/page_test.html | Select-String "PASS|FAIL"
```

## Record the demo media

`tests/record-demo.js` drives the browser version against the simulated machine with Playwright
and saves screenshots plus a `.webm`:

```powershell
npm i --no-save playwright
```

```powershell
node tests/record-demo.js out
```

The files in `docs/media/` were converted from that output with ffmpeg: `libx264 -crf 26` for the
mp4, and `fps=8,scale=260` with a palette for the GIF. `docs/media/android-brew-demo.mp4` was
recorded on the Pixel 7a emulator with the machine's own frames replayed into the WebView.

## Release

1. Bump `android:versionCode` and `android:versionName` in `android/AndroidManifest.xml`.
2. Build a release and note the printed `sha256`.
3. Commit and push, then publish:

```powershell
gh release create v1.0.8 "android/out/k2.apk#SproControl-1.0.8.apk" --title "SproControl 1.0.8" --notes "What changed…`n`nsha256 <hex>"
```

The in-app updater reads `releases/latest`: the tag, the first `.apk` asset, and the `sha256 <hex>`
line in the notes. Keep a release as a draft (`--draft`) until it has been tried on a phone: once
it is published, every installed copy offers it.
