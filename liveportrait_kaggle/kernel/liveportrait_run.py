import os
import sys
import glob
import shutil
import subprocess

print("==================================================")
print(" LivePortrait Kaggle Inference Job Started ")
print("==================================================")

# 1. Check GPU & CUDA
try:
    import torch
    print(f"PyTorch version: {torch.__version__}")
    print(f"CUDA Available: {torch.cuda.is_available()}")
    if torch.cuda.is_available():
        print(f"Device: {torch.cuda.get_device_name(0)}")
        print(f"Device count: {torch.cuda.device_count()}")
    else:
        print("WARNING: CUDA is not available. Execution will be slow.")
except Exception as e:
    print(f"Error checking CUDA: {e}")

WORKING_DIR = "/kaggle/working"
os.chdir(WORKING_DIR)

# 2. Clone LivePortrait Repository
if not os.path.exists("LivePortrait"):
    print("\n>>> Cloning LivePortrait repository...")
    subprocess.run(["git", "clone", "https://github.com/KwaiVGI/LivePortrait.git"], check=True)
else:
    print("LivePortrait repository already present.")

# 3. Install dependencies (binary wheels)
print("\n>>> Installing dependencies...")
cmd_pip = (
    "pip install --prefer-binary "
    "onnxruntime-gpu tyro pykalman imageio-ffmpeg huggingface_hub pyyaml rich albumentations ffmpeg-python"
)
os.system(cmd_pip)

# 4. Download pretrained weights
print("\n>>> Downloading model weights...")
from huggingface_hub import snapshot_download

weights_dir = os.path.join(WORKING_DIR, "LivePortrait", "pretrained_weights")
os.makedirs(weights_dir, exist_ok=True)

try:
    print("Downloading weights from KwaiVGI/LivePortrait...")
    snapshot_download(
        repo_id="KwaiVGI/LivePortrait",
        local_dir=weights_dir,
        local_dir_use_symlinks=False
    )
    print("Successfully downloaded weights from KwaiVGI/LivePortrait.")
except Exception as e:
    print(f"KwaiVGI repo download returned: {e}. Trying fallback repo KlingTeam/LivePortrait...")
    snapshot_download(
        repo_id="KlingTeam/LivePortrait",
        local_dir=weights_dir,
        local_dir_use_symlinks=False
    )
    print("Successfully downloaded weights from KlingTeam/LivePortrait.")

# 5. Data Ingestion
print("\n>>> Ingesting source image and driving video...")
found_source = False

# Search /kaggle/input first
if os.path.exists("/kaggle/input"):
    print("Scanning /kaggle/input...")
    for root, dirs, files in os.walk("/kaggle/input"):
        for f in files:
            if f in ["source.jpg", "source_navy.jpg", "source_black.png", "source_blue.jpg", "driving.mp4", "driving_full.mp4"]:
                dst = os.path.join(WORKING_DIR, f)
                shutil.copy2(os.path.join(root, f), dst)
                print(f"Copied {f} from {root} to {dst}")
                if f == "source.jpg":
                    found_source = True

# Fallback: shallow clone input assets from GitHub repo
if not found_source or not os.path.exists(os.path.join(WORKING_DIR, "source.jpg")):
    print("Downloading input assets from GitHub assets repo fallback...")
    cmd_assets = (
        "git clone --depth 1 https://github.com/sakethreddypingili/liveportrait-assets.git /tmp/lp_in "
        "&& cp /tmp/lp_in/*.jpg /tmp/lp_in/*.png /tmp/lp_in/*.mp4 /kaggle/working/ 2>/dev/null || true"
    )
    os.system(cmd_assets)
    print("Assets ingestion complete.")

print("Available in /kaggle/working/:\n", [f for f in os.listdir(WORKING_DIR) if not os.path.isdir(os.path.join(WORKING_DIR, f))])
os.makedirs("/kaggle/working/output", exist_ok=True)

# 6. Patch argument_config.py for aliases (--source_image / --driving_info)
arg_cfg = os.path.join(WORKING_DIR, "LivePortrait", "src", "config", "argument_config.py")
if os.path.exists(arg_cfg):
    with open(arg_cfg, "r") as f:
        code = f.read()
    code = code.replace('aliases=["-s"]', 'aliases=["-s", "--source_image", "--source-image"]')
    code = code.replace('aliases=["-d"]', 'aliases=["-d", "--driving_info", "--driving-info"]')
    with open(arg_cfg, "w") as f:
        f.write(code)
    print("Patched LivePortrait argument_config.py with --source_image and --driving_info aliases.")

# 7. Run Inference
os.chdir(os.path.join(WORKING_DIR, "LivePortrait"))

runs = [
    {
        "source": "../source.jpg",
        "driving": "../driving.mp4",
        "output_dir": "/kaggle/working/output/source_navy_drama_included",
        "label": "Primary Navy Drama Included T-Shirt"
    },
    {
        "source": "../source_black.png",
        "driving": "../driving.mp4",
        "output_dir": "/kaggle/working/output/source_black_x_logo",
        "label": "Reference Black X-Logo T-Shirt"
    },
    {
        "source": "../source_blue.jpg",
        "driving": "../driving.mp4",
        "output_dir": "/kaggle/working/output/source_blue_x_logo",
        "label": "Reference Light Blue X-Logo T-Shirt"
    }
]

for idx, r in enumerate(runs, 1):
    src = r["source"]
    drv = r["driving"]
    out_dir = r["output_dir"]
    label = r["label"]
    
    if not os.path.exists(src):
        print(f"Warning: {src} missing, skipping {label}")
        continue
    if not os.path.exists(drv):
        print(f"Warning: {drv} missing, skipping {label}")
        continue

    os.makedirs(out_dir, exist_ok=True)
    print(f"\n==================================================")
    print(f"[{idx}/{len(runs)}] Running LivePortrait Inference: {label}")
    print(f"Source: {src}")
    print(f"Driving: {drv}")
    print(f"Output: {out_dir}")
    print(f"==================================================")

    cmd = [
        "python", "inference.py",
        "--source_image", src,
        "--driving_info", drv,
        "--output_dir", out_dir,
        "--flag_relative_motion",
        "--flag_pasteback",
        "--flag_do_crop"
    ]
    
    ret = subprocess.run(cmd)
    print(f"Finished {label} with returncode: {ret.returncode}")

# 8. Organize generated outputs
os.chdir(WORKING_DIR)
print("\n>>> Organizing Generated Videos...")
generated_videos = []
for root, dirs, files in os.walk("/kaggle/working/output"):
    for file in files:
        if file.endswith(".mp4"):
            full_path = os.path.join(root, file)
            generated_videos.append(full_path)
            # Create a clean flat copy in /kaggle/working/output/
            rel_name = os.path.relpath(full_path, "/kaggle/working/output").replace("/", "_")
            flat_out = os.path.join("/kaggle/working/output", rel_name)
            if full_path != flat_out:
                shutil.copy2(full_path, flat_out)
            # Also copy to root working dir
            root_copy = os.path.join(WORKING_DIR, rel_name)
            if full_path != root_copy:
                shutil.copy2(full_path, root_copy)

print(f"\nTotal video files generated: {len(generated_videos)}")
for v in generated_videos:
    print(f"  - {v} ({os.path.getsize(v):,} bytes)")

print("\n==================================================")
print(" LivePortrait Kaggle Inference Job Complete! ")
print("==================================================")
