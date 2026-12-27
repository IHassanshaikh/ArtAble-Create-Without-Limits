# 01 · Product Requirements

## Idea
An accessibility-first creative studio. Make the creative process accessible, not just the software.

## Goal
Blind and low-vision artists and people with limited motor ability can create, hear, feel, and export art.

## Users
| Priority | User | Key need |
|---|---|---|
| 1 (demo lead) | Visually impaired artist | Create by voice, hear the scene, feel it |
| 2 | Limited motor ability | Create entirely by voice and keyboard |

## Core modules (MVP)
| Module | Does | Done when |
|---|---|---|
| **VoiceCanvas** | Speak commands ("draw a mountain", "make the sky purple") and see/edit shapes | 5 commands work end to end by voice |
| **AudioVision** | Reads the artwork aloud: objects, positions, colors | Spoken description matches the canvas |
| **TouchArt** | Exports the art as a raised 3D-printable STL relief | STL opens in a slicer, shapes are raised |
| **Access Layer** | Keyboard, big targets, voice-only path, speech on/off, speed | Full flow works with no mouse |

## Cut from MVP (later)
Gallery, login, social, multi-user, cloud database, full creative companion, hardware integration.

## Success checks
- Create, describe, and export a piece in under 3 minutes with no mouse.
- Works offline from the local database except AI calls (fallback exists).
- Free to run: Gemini free tier, no paid services.
