#!/usr/bin/env python3
"""Turn reference videos into things you can read: contact sheets, timing strips, palettes, transcripts.

  python study_reference.py <video-or-folder> [more ...] --out study
         [--every 1.0] [--at 12.5 --window 1.0] [--colors 8] [--transcribe] [--lang ar]

For each video it writes into <out>/<video-stem>/:
  sheet_01.jpg ...   4x3 grids, one frame every --every seconds (index.md gives the time of each cell)
  strip_<t>.jpg      30 fps frames over --window seconds starting at each --at time: count frames to time motion
  palette.png        a reduced palette of the video (ffmpeg palettegen), and palette.txt with the hex values
  transcript.txt     only with --transcribe (faster-whisper or openai-whisper, if installed; runs locally)
  index.md           duration, size, fps, and what each file shows
Needs ffmpeg and ffprobe on PATH. Nothing is uploaded anywhere.
"""
import argparse, json, math, shutil, subprocess, sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):  # Arabic file names and messages print safely on any console encoding
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

VIDEO = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, **kw)


def probe(path):
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
             "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(path)], text=True)
    d = json.loads(r.stdout or "{}")
    s = (d.get("streams") or [{}])[0]
    num, _, den = (s.get("r_frame_rate") or "0/1").partition("/")
    fps = float(num) / float(den or 1) if float(den or 1) else 0
    return {"duration": float(d.get("format", {}).get("duration", 0)), "width": s.get("width"), "height": s.get("height"), "fps": round(fps, 2)}


def sheets(path, out, every, info):
    cells = 12
    n = max(1, math.ceil(info["duration"] / every))
    pages = math.ceil(n / cells)
    r = run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-vf", f"fps=1/{every},scale=480:-2,tile=4x3:padding=6:color=0x202020",
             "-q:v", "3", str(out / "sheet_%02d.jpg")])
    if r.returncode or not list(out.glob("sheet_*.jpg")):
        return [f"- contact sheets: FAILED ({(r.stderr or b'').decode('utf-8', 'replace').strip()[:200]})"]
    rows = []
    for p in range(pages):
        a, b = p * cells * every, min(info["duration"], (p + 1) * cells * every)
        rows.append(f"- sheet_{p + 1:02d}.jpg: {a:.1f}s to {b:.1f}s, read left to right, top to bottom, one cell every {every}s")
    return rows


def strip(path, out, at, window):
    name = f"strip_{at:.2f}s.jpg".replace(".", "_", 1)
    frames = max(1, round(window * 30))
    cols = 10
    rows = math.ceil(frames / cols)
    r = run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-t", str(window), "-i", str(path), "-vf",
             f"fps=30,scale=320:-2,tile={cols}x{rows}:padding=4:color=0x202020", "-frames:v", "1", "-q:v", "3", str(out / name)])
    if r.returncode or not (out / name).exists():
        return f"- {name}: FAILED (is {at}s inside the video?)"
    return f"- {name}: {frames} frames at 30 fps from {at}s (one cell = 33 ms). Count cells from the first to the last changed frame to time a motion."


def palette(path, out, colors):
    run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-vf", f"fps=2,scale=320:-2,palettegen=max_colors={colors}:stats_mode=full:reserve_transparent=0",
         str(out / "palette_raw.png")])
    raw = run(["ffmpeg", "-v", "error", "-i", str(out / "palette_raw.png"), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]).stdout
    seen = []
    for i in range(0, len(raw) - 2, 3):
        hx = "#{:02X}{:02X}{:02X}".format(raw[i], raw[i + 1], raw[i + 2])
        if hx not in seen:
            seen.append(hx)
    seen = seen[:colors]
    (out / "palette.txt").write_text("\n".join(seen) + "\n", encoding="utf-8")
    # A readable swatch strip: one 80x80 block per color.
    if seen:
        inputs, filt = [], []
        for i, hx in enumerate(seen):
            inputs += ["-f", "lavfi", "-i", f"color=c=0x{hx[1:]}:s=80x80:d=1"]
            filt.append(f"[{i}:v]")
        run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", "".join(filt) + f"hstack=inputs={len(seen)}" if len(seen) > 1 else "null",
             "-frames:v", "1", str(out / "palette.png")])
    (out / "palette_raw.png").unlink(missing_ok=True)
    return f"- palette.png / palette.txt: {len(seen)} palette colors (ffmpeg's reduced palette, not ranked by area): {' '.join(seen)}. Filmed screens shift color: treat as approximate."


def transcribe(path, out, lang):
    try:
        from faster_whisper import WhisperModel
        def run_on(device):
            model = WhisperModel("small", device=device, compute_type="int8")
            segs, _ = model.transcribe(str(path), language=lang)  # first use downloads the model once, then runs offline
            return [f"[{s.start:6.1f}-{s.end:6.1f}] {s.text.strip()}" for s in segs]
        try:
            lines = run_on("auto")
        except RuntimeError:  # a GPU without its CUDA libraries: the CPU is slower but always works
            lines = run_on("cpu")
    except ImportError:
        if not shutil.which("whisper"):
            return "- transcript: skipped (install faster-whisper or openai-whisper to enable)"
        run(["whisper", str(path), "--model", "small", "--output_format", "txt", "--output_dir", str(out)] + (["--language", lang] if lang else []))
        produced = out / (Path(path).stem + ".txt")
        lines = produced.read_text(encoding="utf-8").splitlines() if produced.exists() else []
    (out / "transcript.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return f"- transcript.txt: {len(lines)} lines (speech only; music-only reels give an empty file)"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--out", default="study")
    ap.add_argument("--every", type=float, default=1.0)
    ap.add_argument("--at", type=float, action="append", default=[], help="start of a 30 fps timing strip (seconds); repeatable")
    ap.add_argument("--window", type=float, default=1.0)
    ap.add_argument("--colors", type=int, default=8)
    ap.add_argument("--transcribe", action="store_true")
    ap.add_argument("--lang", default=None, help="speech language for the transcript, e.g. ar or en")
    a = ap.parse_args()
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        sys.exit("ffmpeg and ffprobe are required (https://ffmpeg.org/download.html).")
    files = []
    for i in a.inputs:
        p = Path(i)
        files += sorted(x for x in p.rglob("*") if x.suffix.lower() in VIDEO) if p.is_dir() else [p]
    if not files:
        sys.exit("No video files found.")
    root = Path(a.out)
    for f in files:
        info = probe(f)
        out = root / f.stem
        out.mkdir(parents=True, exist_ok=True)
        lines = [f"# {f.name}", "", f"{info['duration']:.1f}s, {info['width']}x{info['height']}, {info['fps']} fps", ""]
        lines += sheets(f, out, a.every, info)
        lines += [strip(f, out, t, a.window) for t in a.at]
        lines.append(palette(f, out, a.colors))
        if a.transcribe:
            has_audio = run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(f)], text=True).stdout.strip()
            if not has_audio:
                lines.append("- transcript: skipped (no audio track)")
            else:
                try:
                    lines.append(transcribe(f, out, a.lang))
                except Exception as e:  # a transcript is a bonus: never lose the sheets because of it
                    lines.append(f"- transcript: failed ({type(e).__name__}: {e})")
        (out / "index.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"{f.name}: {info['duration']:.1f}s -> {out}")


if __name__ == "__main__":
    main()
