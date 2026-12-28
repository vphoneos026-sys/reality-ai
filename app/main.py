from __future__ import annotations

import os
import secrets
import threading
from pathlib import Path
from typing import Literal

import torch
from diffusers import StableDiffusionPipeline
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

ROOT = Path(__file__).resolve().parent.parent
STATIC_DIR = ROOT / "static"
OUTPUT_DIR = ROOT / "data" / "generated"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Stable Diffusion 1.5 is not a safe fit for a 4 GB RAM server.
# The minimum can be raised by configuration, never lowered below this guard.
MIN_RAM_GB = max(8.0, float(os.getenv("REALITY_MIN_RAM_GB", "8")))
MODEL_ID = os.getenv("REALITY_IMAGE_MODEL", "stable-diffusion-v1-5/stable-diffusion-v1-5")
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
PIPELINE: StableDiffusionPipeline | None = None
PIPELINE_LOCK = threading.Lock()
GENERATION_LOCK = threading.Lock()


def get_total_memory_gb() -> float | None:
    """Return the effective RAM limit (host or container), in GiB."""
    limits: list[float] = []

    # Container limits take precedence over host RAM when Reality AI runs in Docker.
    for cgroup_path in (
        Path("/sys/fs/cgroup/memory.max"),  # cgroup v2
        Path("/sys/fs/cgroup/memory/memory.limit_in_bytes"),  # cgroup v1
    ):
        try:
            raw = cgroup_path.read_text(encoding="ascii").strip()
            if raw != "max":
                byte_limit = int(raw)
                # cgroup v1 may report a huge sentinel when no limit is set.
                if 0 < byte_limit < 2**60:
                    limits.append(byte_limit / (1024 ** 3))
        except (OSError, ValueError):
            pass

    try:
        with open("/proc/meminfo", "r", encoding="ascii") as meminfo:
            for line in meminfo:
                if line.startswith("MemTotal:"):
                    kib = int(line.split()[1])
                    limits.append(kib / (1024 * 1024))
                    break
    except (OSError, ValueError, IndexError):
        pass

    try:
        pages = os.sysconf("SC_PHYS_PAGES")
        page_size = os.sysconf("SC_PAGE_SIZE")
        limits.append((pages * page_size) / (1024 ** 3))
    except (AttributeError, OSError, ValueError):
        pass

    return min(limits) if limits else None

def generation_block_reason() -> str | None:
    ram_gb = get_total_memory_gb()
    if ram_gb is None:
        return "تعذر التحقق من ذاكرة الخادم؛ تم إيقاف التوليد احتياطياً."
    if ram_gb < MIN_RAM_GB:
        return f"ذاكرة الخادم {ram_gb:.1f}GB فقط. يحتاج هذا المحرك إلى {MIN_RAM_GB:.0f}GB RAM على الأقل."
    return None


app = FastAPI(title="Reality AI Local Image Studio", version="0.2.0")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=1200)
    negative_prompt: str = Field(default="", max_length=1200)
    width: Literal[512, 640, 768] = 512
    height: Literal[512, 640, 768] = 512
    steps: int = Field(default=20, ge=1, le=30)
    guidance_scale: float = Field(default=7.0, ge=1.0, le=12.0)
    seed: int | None = Field(default=None, ge=0, le=2**32 - 1)


def get_pipeline() -> StableDiffusionPipeline:
    global PIPELINE
    if PIPELINE is None:
        with PIPELINE_LOCK:
            if PIPELINE is None:
                dtype = torch.float16 if DEVICE == "cuda" else torch.float32
                pipe = StableDiffusionPipeline.from_pretrained(
                    MODEL_ID,
                    torch_dtype=dtype,
                    use_safetensors=True,
                )
                pipe = pipe.to(DEVICE)
                pipe.enable_attention_slicing()
                PIPELINE = pipe
    return PIPELINE


@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
def health():
    ram_gb = get_total_memory_gb()
    blocked = generation_block_reason()
    return {
        "status": "ok",
        "engine": "diffusers",
        "model": MODEL_ID,
        "device": DEVICE,
        "ram_gb": round(ram_gb, 2) if ram_gb is not None else None,
        "minimum_ram_gb": MIN_RAM_GB,
        "generation_available": blocked is None,
        "generation_block_reason": blocked,
        "model_loaded": PIPELINE is not None,
        "billing": "local-only; no paid API configured",
    }


@app.post("/api/generate")
async def generate(request: GenerateRequest):
    blocked = generation_block_reason()
    if blocked:
        raise HTTPException(status_code=503, detail=blocked)

    try:
        def render():
            # Serialize inference to avoid concurrent requests exhausting local RAM/VRAM.
            with GENERATION_LOCK:
                pipe = get_pipeline()
                generator_device = DEVICE if DEVICE == "cuda" else "cpu"
                generator = torch.Generator(device=generator_device)
                seed = request.seed if request.seed is not None else secrets.randbelow(2**32)
                generator.manual_seed(seed)
                result = pipe(
                    prompt=request.prompt,
                    negative_prompt=request.negative_prompt or None,
                    width=request.width,
                    height=request.height,
                    num_inference_steps=request.steps,
                    guidance_scale=request.guidance_scale,
                    generator=generator,
                )
                filename = f"{secrets.token_hex(12)}.png"
                result.images[0].save(OUTPUT_DIR / filename, format="PNG")
                return {"filename": filename, "seed": seed, "url": f"/api/images/{filename}"}

        return await run_in_threadpool(render)
    except Exception as exc:
        # Keep server details out of the response; full diagnostics belong in server logs.
        print(f"Image generation failed: {type(exc).__name__}: {exc}")
        raise HTTPException(status_code=500, detail="تعذر توليد الصورة. تحقق من تثبيت PyTorch والذاكرة واتصال تنزيل النموذج.") from exc


@app.get("/api/images")
def list_images():
    images = sorted(OUTPUT_DIR.glob("*.png"), key=lambda p: p.stat().st_mtime, reverse=True)
    return [{"filename": p.name, "url": f"/api/images/{p.name}"} for p in images[:100]]


@app.get("/api/images/{filename}")
def get_image(filename: str):
    # Restrict access to generated PNG files inside the output directory.
    if Path(filename).name != filename or not filename.endswith(".png"):
        raise HTTPException(status_code=404, detail="Not found")
    path = OUTPUT_DIR / filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Not found")
    return FileResponse(path, media_type="image/png", filename=filename)
