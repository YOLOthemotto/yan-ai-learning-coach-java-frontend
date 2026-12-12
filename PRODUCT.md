# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is the owner of this personal project, who is studying Java/Spring AI, Python, and AI application engineering. The project may also be demonstrated during interviews.

## Product Purpose

Yan AI Learning Coach is intended to help its owner learn technical topics through clear, step-by-step explanations and, over time, support personal learning workflows. In phase one, success means asking a question in the browser and receiving a clear, appropriately paced answer.

## Positioning

Unlike a generic chat-only demo, the project is being developed as a learning coach that emphasizes understanding and guided explanation. The current phase is only a basic AI chat experience; persistence, retrieval, tools, and agent workflows are later roadmap items, not current capabilities.

## Operating Context

The initial experience is a browser-based frontend paired with the Java Spring Boot backend. It is used during personal software-development study and may be shown as a project demonstration in interviews.

## Capabilities and Constraints

- The Java frontend is a standalone project at `/Users/yancenxin/WebstormProjects/yan-ai-learning-coach-java-frontend`.
- The Java frontend, Python frontend, and Java backend repository must remain separate; do not reuse or modify the Python frontend as part of Java frontend work.
- The UI is in Simplified Chinese.
- Model credentials belong on the backend and must never be stored in or sent from the frontend.
- Phase one is limited to a non-persistent chat request/response flow. It excludes conversation persistence, RAG, tool calling, and agent workflows.
- The backend roadmap targets Java 21, Spring Boot 4.2, and Spring AI 2.1.

## Brand Commitments

No brand assets, visual identity, or named design references have been specified.

## Evidence on Hand

This is a personal learning project and may be used as an interview demonstration. No customer evidence, testimonials, usage statistics, or production claims have been provided; do not invent them.

## Product Principles

1. Help the learner understand concepts rather than merely return an answer.
2. Introduce capability incrementally and do not imply roadmap features are already implemented.
3. Keep the Java and Python implementations, their configuration, and their source files isolated.
4. Protect model credentials by keeping them in the backend.
