# Anatomy of a Prompt

An interactive scroll-driven explainer tracing how a language model processes text — from raw input to generated response.

Built with GSAP ScrollTrigger, vanilla JS, HTML, and CSS. No frameworks.

## Stages

1. **Input** — Raw text arrives as a character string
2. **Tokenization** — Text is split into subword tokens with numeric IDs
3. **Embedding** — Tokens are mapped to points in semantic space
4. **Attention** — Tokens attend to each other across the sequence
5. **Layers** — Representations are refined through 96 transformer layers
6. **Output** — A probability distribution generates the response token by token

## Running locally

Just open `index.html` in a browser. No build step required.

## Tech

- [GSAP 3](https://gsap.com/) + ScrollTrigger for scroll-driven animations
- Canvas API for the embedding visualization
- Vanilla JS for all interactive logic

---

Designed and built by [Arshya Gupta](https://arshyagupta.cargo.site)
