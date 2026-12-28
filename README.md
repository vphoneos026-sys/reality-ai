# Reality AI — Local Image Studio

A local-first text-to-image starter built with FastAPI and Hugging Face Diffusers. It does not configure a paid inference API, cloud image provider, or API key.

## Requirements

- Python 3.10+
- 8 GB RAM minimum for experimentation; more is recommended.
- NVIDIA GPU with compatible CUDA/PyTorch is strongly recommended. CPU inference is supported but can be very slow.
- Disk space and an internet connection for the first model download. Model weights are cached locally after download.

## Run locally

1. Create and activate a virtual environment.
2. Install a PyTorch build suitable for your operating system and hardware from the official PyTorch installation selector.
3. Install the remaining dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Start the local server:

   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

5. Open http://127.0.0.1:8000.

The first generation downloads the configured model. The default is Stable Diffusion 1.5. To select another Diffusers-compatible model, set `REALITY_IMAGE_MODEL` before starting the server. Check the model's license and hardware requirements before use.

## Local-only and cost safeguards

- The server binds to `127.0.0.1` by default; do not expose it publicly without authentication and security review.
- Image generation runs on the machine where this Python service runs. Deploying this app to a general web host does not make the host's CPU/GPU a free local inference machine.
- No paid API integration or billing credentials are included.
- Model downloads use the model host on first run; downloads and local compute may have bandwidth, electricity, and storage costs.
- Generated images are stored in `data/generated` and are not automatically uploaded elsewhere.

## API

- `GET /api/health` — runtime and model status
- `POST /api/generate` — generate a PNG from a prompt
- `GET /api/images` — list recent generated images
- `GET /api/images/{filename}` — retrieve a generated PNG

This is an initial integration scaffold. Run hardware-specific tests before production use.
