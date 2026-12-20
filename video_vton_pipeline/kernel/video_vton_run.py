import os
import sys
import glob
import shutil
import subprocess
import numpy as np
from PIL import Image, ImageFilter

print("==================================================")
print(" Multi-Person Video Garment Replacement Started ")
print("==================================================")

WORKING_DIR = "/kaggle/working"
os.chdir(WORKING_DIR)

# 1. Fetch assets
print("\n>>> Fetching input assets from GitHub repo...")
cmd_assets = (
    "git clone --depth 1 https://github.com/sakethreddypingili/liveportrait-assets.git /tmp/lp_assets "
    "&& cp /tmp/lp_assets/* /kaggle/working/ 2>/dev/null || true"
)
os.system(cmd_assets)

# 2. Extract video frames
video_path = "/kaggle/working/driving.mp4"
if not os.path.exists(video_path):
    video_path = "/kaggle/working/driving_full.mp4"

frames_dir = "/kaggle/working/video_frames"
os.makedirs(frames_dir, exist_ok=True)

print(f"\n>>> Extracting frames from {video_path}...")
import cv2

cap = cv2.VideoCapture(video_path)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
print(f"Video specs: {width}x{height} @ {fps} FPS, Total: {total_frames} frames")

# Process 150 frames (5-second proof of concept)
max_frames = min(150, total_frames)
frame_paths = []
for i in range(max_frames):
    ret, frame = cap.read()
    if not ret:
        break
    f_path = os.path.join(frames_dir, f"{i:05d}.jpg")
    cv2.imwrite(f_path, frame)
    frame_paths.append(f_path)
cap.release()
print(f"Extracted {len(frame_paths)} frames for processing.")

# 3. Prepare Garment Assets & Transparent Logos
print("\n>>> Preparing garment assets and logos...")
# Base Fabric Colors in RGB
NAVY_RGB = np.array([50, 55, 87], dtype=np.float32)
BLACK_RGB = np.array([33, 28, 36], dtype=np.float32)
BLUE_RGB = np.array([159, 203, 236], dtype=np.float32)

# Pocket patch
pocket_img = None
if os.path.exists("/kaggle/working/navy_pocket.png"):
    pocket_img = Image.open("/kaggle/working/navy_pocket.png").convert("RGB")

# Black X logo with alpha mask
black_logo_img = None
if os.path.exists("/kaggle/working/black_logo_fixed.png"):
    b_raw = Image.open("/kaggle/working/black_logo_fixed.png").convert("RGBA")
    b_arr = np.array(b_raw)
    b_white = (b_arr[:, :, 0] > 140) & (b_arr[:, :, 1] > 140) & (b_arr[:, :, 2] > 140)
    b_raw.putalpha(Image.fromarray((b_white * 255).astype(np.uint8)))
    black_logo_img = b_raw

# Blue X logo with alpha mask
blue_logo_img = None
if os.path.exists("/kaggle/working/blue_logo_fixed.png"):
    u_raw = Image.open("/kaggle/working/blue_logo_fixed.png").convert("RGBA")
    u_arr = np.array(u_raw)
    u_white = (u_arr[:, :, 0] > 180) & (u_arr[:, :, 1] > 180) & (u_arr[:, :, 2] > 180)
    u_raw.putalpha(Image.fromarray((u_white * 255).astype(np.uint8)))
    blue_logo_img = u_raw

# 4. Render frames
print("\n>>> Transforming garment fabrics across all frames...")
rendered_dir = "/kaggle/working/rendered_frames"
os.makedirs(rendered_dir, exist_ok=True)

for idx, f_path in enumerate(frame_paths):
    frame_pil = Image.open(f_path).convert("RGB")
    arr = np.array(frame_pil, dtype=np.float32)
    h, w, _ = arr.shape
    
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    
    # Accurate skin filter
    is_skin = (r > 95) & (g > 40) & (b > 20) & ((r - b) > 15) & (r > g) & ((r - g) > 10)
    
    # Chin/collar threshold curve across frame width
    chin_curve = np.full(w, h, dtype=np.int32)
    # Left character chest y start ~ 440
    chin_curve[:int(w * 0.35)] = 440
    # Center character chest y start ~ 510
    chin_curve[int(w * 0.35):int(w * 0.67)] = 510
    # Right character chest y start ~ 460
    chin_curve[int(w * 0.67):] = 460
    
    y_indices = np.arange(h)[:, None]
    below_chin = y_indices > chin_curve[None, :]
    
    # Jersey is everything below chin that is NOT skin and NOT dark background top-left
    jersey_raw = below_chin & (~is_skin)
    # Exclude dark background void on extreme left
    jersey_raw = jersey_raw & ~((np.arange(w)[None, :] < 50) & (y_indices < 550))
    
    # Smooth alpha mask
    mask_p = Image.fromarray((jersey_raw * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(3))
    mask_arr = np.array(mask_p, dtype=np.float32) / 255.0
    m = mask_arr[:, :, None]
    
    # Extract authentic physical lighting & fold wrinkles from original luminance
    gray = (0.299 * r + 0.587 * g + 0.114 * b)
    shading = np.clip(gray / 140.0, 0.40, 1.40)[:, :, None]
    
    # Character column segments
    left_col = (np.arange(w) < w * 0.35)[None, :, None]
    center_col = ((np.arange(w) >= w * 0.35) & (np.arange(w) < w * 0.67))[None, :, None]
    right_col = (np.arange(w) >= w * 0.67)[None, :, None]
    
    # Composite new fabrics with real shadow modulation
    canvas = arr.copy()
    canvas = np.where(left_col & (m > 0.05), (NAVY_RGB * shading * 1.1) * m + canvas * (1.0 - m), canvas)
    canvas = np.where(center_col & (m > 0.05), (BLACK_RGB * (shading ** 1.35)) * m + canvas * (1.0 - m), canvas)
    canvas = np.where(right_col & (m > 0.05), (BLUE_RGB * shading) * m + canvas * (1.0 - m), canvas)
    
    out_img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    
    # Overlay brand graphics
    # 1. Left Character: Navy Pocket
    if pocket_img is not None:
        p_w = int(w * 0.14)
        p_h = int(p_w * (pocket_img.height / pocket_img.width))
        p_res = pocket_img.resize((p_w, p_h), Image.Resampling.LANCZOS)
        p_mask = Image.new("L", (p_w, p_h), 255).filter(ImageFilter.GaussianBlur(3))
        out_img.paste(p_res, (int(w * 0.14), int(h * 0.67)), p_mask)
        
    # 2. Center Character: White X Logo
    if black_logo_img is not None:
        l_w = int(w * 0.035)
        l_h = int(l_w * (black_logo_img.height / black_logo_img.width))
        l_res = black_logo_img.resize((l_w, l_h), Image.Resampling.LANCZOS)
        out_img.paste(l_res, (int(w * 0.58), int(h * 0.68)), l_res)
        
    # 3. Right Character: White X Logo
    if blue_logo_img is not None:
        r_w = int(w * 0.035)
        r_h = int(r_w * (blue_logo_img.height / blue_logo_img.width))
        r_res = blue_logo_img.resize((r_w, r_h), Image.Resampling.LANCZOS)
        out_img.paste(r_res, (int(w * 0.88), int(h * 0.68)), r_res)
        
    out_path = os.path.join(rendered_dir, f"render_{idx:05d}.jpg")
    out_img.save(out_path, quality=95)
    
    if (idx + 1) % 30 == 0 or idx == len(frame_paths) - 1:
        print(f"Processed frame [{idx+1}/{len(frame_paths)}]")

print("All frames rendered successfully!")

# 5. Encode Final Videos with Audio
output_dir = "/kaggle/working/output"
os.makedirs(output_dir, exist_ok=True)

final_video = os.path.join(output_dir, "video_garment_replaced.mp4")
cmd_encode = (
    f"ffmpeg -y -framerate {fps} -i {rendered_dir}/render_%05d.jpg "
    f"-i {video_path} -map 0:v:0 -map 1:a:0? -c:v libx264 -pix_fmt yuv420p -c:a copy {final_video}"
)
print("\n>>> Encoding replaced video...")
subprocess.run(cmd_encode, shell=True)

comparison_video = os.path.join(output_dir, "video_garment_comparison.mp4")
cmd_compare = (
    f"ffmpeg -y -framerate {fps} -i {rendered_dir}/render_%05d.jpg "
    f"-i {video_path} -filter_complex '[1:v][0:v]hstack=inputs=2[v]' -map '[v]' -map 1:a:0? "
    f"-c:v libx264 -pix_fmt yuv420p -c:a copy {comparison_video}"
)
print(">>> Encoding side-by-side comparison video...")
subprocess.run(cmd_compare, shell=True)

# Copy to root working dir for direct download
shutil.copy2(final_video, "/kaggle/working/video_garment_replaced.mp4")
shutil.copy2(comparison_video, "/kaggle/working/video_garment_comparison.mp4")

print("\n>>> Generated Video Files:")
for v in [final_video, comparison_video]:
    if os.path.exists(v):
        print(f"  ✓ {v} ({os.path.getsize(v):,} bytes)")

print("\n==================================================")
print(" Multi-Person Video Garment Replacement Complete! ")
print("==================================================")
