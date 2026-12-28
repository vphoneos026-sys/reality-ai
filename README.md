# Reality AI — Local Image Studio

A local-first text-to-image starter built with FastAPI and Hugging Face Diffusers. It does not configure a paid inference API, cloud image provider, or API key.

## Hardware compatibility

- **8 GB RAM is the hard minimum configured for this Stable Diffusion 1.5 integration; 16 GB or more is preferable.**
- An NVIDIA GPU with compatible CUDA/PyTorch is strongly recommended. CPU inference is supported only on adequately sized machines and can be very slow.
- On a server limited to **4 GB RAM**, the API and interface can start, but image generation is deliberately blocked with HTTP 503 before model loading. This avoids exhausting server memory. Do not lower the guard to force generation.
- The health endpoint reports detected RAM, the minimum, and whether generation is available. Container/cgroup memory limits are checked as well as host RAM.

## Run locally

1. Create and activate a virtual environment.
2. Install a PyTorch build suitable for your operating system and hardware from the official PyTorch installation selector.
3. Install the remaining dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Start the server:

   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

5. Open http://127.0.0.1:8000.

The first generation on a compatible machine downloads the configured model. The default is Stable Diffusion 1.5. To select another Diffusers-compatible model, set `REALITY_IMAGE_MODEL` before starting the server. Check the model's license and hardware requirements before use.

## Local-only and cost safeguards

- No paid API integration, remote inference endpoint, or billing credentials are included.
- Inference runs on the machine/container where this Python service runs. Deploying to a general web host does not provide free GPU inference.
- The model download requires internet bandwidth and disk space; subsequent runs use the local model cache. Local compute also uses electricity.
- The server binds to `127.0.0.1` by default. Do not expose it publicly without authentication, TLS, rate limiting, and a security review.
- Generated images are stored in `data/generated` and are not automatically uploaded elsewhere.

## Android phone engine (experimental)\n\nReality AI can optionally send generation requests from the phone browser to a local `stable-diffusion.cpp` server running on `127.0.0.1:8368`. See [mobile/README.md](mobile/README.md) for Termux build steps, tiny-model guidance, and browser permission/CORS caveats. The phone has 8 GB physical RAM but the available memory is lower because Android uses part of it; start with a tiny distilled model.\n\n## API

- `GET /api/health` — runtime, effective RAM, and generation availability
- `POST /api/generate` — generate a PNG when the memory guard allows it
- `GET /api/images` — list recent generated images
- `GET /api/images/{filename}` — retrieve a generated PNG

## Test

Install development dependencies and run:

```bash
pip install -r requirements-dev.txt
pytest -q
```

The tests cover the health response, interface, path traversal rejection, and safe refusal to generate when RAM is below the configured minimum or cannot be detected. They do not download model weights or run a real image-generation inference.
