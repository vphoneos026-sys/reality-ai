# Reality AI — Android local image engine

This companion setup lets the Android phone perform image inference while the Reality AI web interface remains on the server. Prompts are sent from the browser to the phone's loopback address (`127.0.0.1`); image generation is not sent to a paid cloud API.

## Important device constraints

- 8 GB is the phone's advertised physical RAM, not 8 GB free for AI. Android and other apps use a substantial share.
- Start with a tiny distilled SD model such as [SDXS-512](https://huggingface.co/akleine/sdxs-512) or another model explicitly supported by the selected stable-diffusion.cpp release. Download model files manually; this project does not silently download large weights.
- Use 512×512 and the model's recommended low step count for the first test. Close other apps and keep the phone cool. Generation may be slow or may fail from memory pressure.
- The build below uses the CPU backend. Do not assume Mali graphics acceleration is available through the OpenCL path; upstream's documented OpenCL path is targeted at Adreno GPUs.
- This is an experimental compatibility path, not a guarantee that every Android chipset/model combination will run.

## 1. Install Termux

Install Termux from its official F-Droid or GitHub distribution. Open it and run:

```sh
pkg update && pkg upgrade
pkg install git cmake ninja clang python libwebp
```

## 2. Build stable-diffusion.cpp for Android

```sh
git clone --recursive https://github.com/leejet/stable-diffusion.cpp
cd stable-diffusion.cpp
cmake -S . -B build -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DGGML_OPENMP=OFF \
  -DSD_WEBP=OFF \
  -DSD_WEBM=OFF
cmake --build build --config Release -j2
```

The upstream project supports Android through Termux and provides CPU inference. Its command-line options and build requirements can change; consult its current build guide if CMake fails.

## 3. Add a model and start the local server

Create a model directory and place the model files you downloaded there:

```sh
mkdir -p "$HOME/reality-models"
```

Start the server:

```sh
./build/bin/sd-server --model-dir "$HOME/reality-models"
```

Keep Termux open while generating. On the same phone, open the local server UI at:

```
http://127.0.0.1:8368/
```

Use the built-in UI to select/configure a compatible model and confirm one image can be generated locally. The server exposes a Stable Diffusion WebUI-compatible API at `/sdapi/v1/txt2img`.

## 4. Connect the Reality AI interface

1. Open the Reality AI website in the browser on the same Android phone that is running Termux.
2. In **مصدر التوليد**, choose **الهاتف — محلي**.
3. Keep the address as `http://127.0.0.1:8368`.
4. Tap **فحص اتصال الهاتف**. If the browser asks for local-network access, allow it for this site.
5. Generate a 512×512 image.

The web interface calls `GET /sdapi/v1/sd-models`? No; the connection check uses `GET /v1/models` and generation uses `POST /sdapi/v1/txt2img`. If the browser blocks the cross-origin localhost request (CORS or local-network access policy), use the built-in local UI at `http://127.0.0.1:8368/` for now; do not expose the phone server to the public internet to work around it.

## Privacy and cost

- No paid API key, paid inference provider, or automatic subscription is required.
- Model downloads use internet data and local storage. Choose and download them manually.
- The prompt and generated image are processed on the phone when the phone engine is selected.
- Keep the server bound to loopback. Do not use a public bind address, router port forwarding, or expose the API to the internet.
- Stop the server with Ctrl+C in Termux when finished.
