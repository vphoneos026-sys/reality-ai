# Reality AI — Android local image engine (experimental)

## Current device assessment

The target phone is a Samsung Galaxy A07 with **4 GB physical RAM + 4 GB RAM Plus (virtual memory)**. RAM Plus uses storage and is not equivalent to 8 GB physical RAM. Android and running apps consume part of the physical memory, so the memory available to an image model is lower still.

**This phone configuration has not been verified to run a diffusion model.** Do not assume that Stable Diffusion 1.5, SDXS-512, or another model will fit or run acceptably. CPU-only inference may be very slow or fail from memory pressure.

## Important: no-install mode is not implemented

The current phone connector in the Reality AI web page expects a separate Android process listening on `127.0.0.1:8368`. A browser page cannot create or start that process by itself.

The documented `stable-diffusion.cpp` route requires installing/building software on Android (for example, with Termux) and manually supplying compatible model files. Since the user has said they do not have Termux and wants to do everything from ChatGPT, **that route is not currently usable**. Do not present the phone engine as ready until a runtime is installed and tested.

A true no-Termux solution would require a separately packaged Android app or a browser-based inference runtime, plus a compatible, sufficiently small model. Neither has been built or tested in this repository yet.

## Cost, data, and safety

- No paid inference API, API key, subscription, or billing integration is configured.
- Do not download model weights automatically. Model files can be large and consume mobile data and storage.
- Do not expose a phone inference server to the public internet or configure router port forwarding.
- The server-side Stable Diffusion 1.5 endpoint remains blocked on the 4 GB server by its 8 GB RAM safety minimum.
- No real image generation has been verified on the Galaxy A07.

## What is required before enabling phone generation

1. Select a runtime that explicitly supports the phone's Android version and chipset.
2. Confirm the exact model format and memory requirements.
3. Package or install the runtime with the user's consent.
4. Test one small image locally and measure memory use, speed, and stability.
5. Only then enable the phone connector in the Reality AI UI.
