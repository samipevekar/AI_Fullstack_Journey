# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Run Server**: `node server.mjs`
- **Run Tests / Scripts**: `node test-ingest.mjs`, `node test-pdf-ingest.mjs`, `node rrf-test.mjs`, `node mmr-test.mjs`, `node rerank-test.mjs`, `node hash-test.mjs`, `node test-filter.mjs`

## Architecture & Big Picture

This repository is a modular Retrieval-Augmented Generation (RAG) backend built in Node.js using Express, PostgreSQL (with pgvector for vector search and full-text search), and the Vercel AI SDK along with LangChain text splitters.

- **`server.mjs`**: Express server providing endpoints for `/chat` (answering questions using retrieved contexts), `/ingest` (text document ingestion), and `/ingest-pdf` (PDF document uploads via `multer`).
- **`rag.mjs`**: Core RAG logic including:
  - Document and PDF processing, text cleaning, chunking via `RecursiveCharacterTextSplitter`, and incremental caching/hashing (`sha256`).
  - Embeddings using Google's `gemini-embedding-2` via the Vercel AI SDK.
  - Hybrid search combining pgvector vector similarity and PostgreSQL full-text search (`fts`), combined using Reciprocal Rank Fusion (RRF).
  - Advanced reranking & diversity selection using Maximal Marginal Relevance (MMR) and Cohere rerank.
- **Test Scripts**: Various standalone `.mjs` scripts in the root (`test-ingest.mjs`, `test-pdf-ingest.mjs`, `rrf-test.mjs`, etc.) used for testing specific RAG pipeline stages and integrations.
