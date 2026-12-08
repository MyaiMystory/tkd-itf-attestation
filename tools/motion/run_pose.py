import sys, json, subprocess, numpy as np, mediapipe as mp
from mediapipe.tasks import python as mpp
from mediapipe.tasks.python import vision
src, out, fps = sys.argv[1], sys.argv[2], int(sys.argv[3])
X0, Y0, W, H = 440, 80, 1680, 940
cmd = ['ffmpeg', '-v', 'error', '-i', src, '-vf', f'fps={fps},crop={W}:{H}:{X0}:{Y0}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
opt = vision.PoseLandmarkerOptions(base_options=mpp.BaseOptions(model_asset_path='pose_landmarker_heavy.task'), running_mode=vision.RunningMode.VIDEO, num_poses=1, min_pose_detection_confidence=0.3, min_tracking_confidence=0.3)
lm = vision.PoseLandmarker.create_from_options(opt)
res = []; i = 0
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    img = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.frombuffer(b, np.uint8).reshape(H, W, 3).copy())
    r = lm.detect_for_video(img, int(i * 1000 / fps))
    if r.pose_landmarks:
        res.append(dict(t=i / fps, img=[[l.x * W, l.y * H, l.z * W, l.visibility] for l in r.pose_landmarks[0]], world=[[l.x, l.y, l.z] for l in r.pose_world_landmarks[0]]))
    else: res.append(dict(t=i / fps, img=None, world=None))
    i += 1
json.dump(res, open(out, 'w'))
print(len(res), sum(1 for r in res if r['img']))
