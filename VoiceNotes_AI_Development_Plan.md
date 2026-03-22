# VoiceNotes AI — Mobile App Development Plan

> **Codename:** VoiceNotes AI
> **Platforms:** iOS & Android
> **Version:** 1.0 MVP
> **Last Updated:** March 2026

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Core Features](#2-core-features)
3. [Technical Architecture](#3-technical-architecture)
4. [Platform-Specific Considerations](#4-platform-specific-considerations)
5. [Security & Privacy](#5-security--privacy)
6. [AI Pipeline](#6-ai-pipeline)
7. [Cloud Storage Integration](#7-cloud-storage-integration)
8. [Dashboard & UI](#8-dashboard--ui)
9. [Development Phases & Milestones](#9-development-phases--milestones)
10. [Tech Stack](#10-tech-stack)
11. [Risks & Mitigations](#11-risks--mitigations)
12. [Legal & Compliance](#12-legal--compliance)

---

## 1. Project Overview

VoiceNotes AI is a mobile application that allows users to instantly trigger audio recording via gestures, widgets, or hardware shortcuts — then automatically generates structured AI-powered notes in the background. All recordings are securely stored, managed via a central dashboard, and optionally synced to cloud storage providers.

### Goals

- **Frictionless capture** — start recording in under 1 second, hands-free
- **AI-generated notes** — transcription, summaries, action items, and tags
- **Call recording** — ambient and phone call audio capture
- **Security-first** — encrypted at rest and in transit
- **Multi-cloud sync** — Google Drive, iCloud, Dropbox

---

## 2. Core Features

### 2.1 Trigger & Recording Mechanisms

| Trigger Type | Description |
|---|---|
| **Home Screen Widget** | One-tap record button on iOS/Android widget |
| **Gesture Trigger** | Shake-to-record, double-tap power button, or squeeze gesture |
| **Lock Screen Shortcut** | Record without unlocking the device |
| **Voice Activation** | Wake word (e.g., "Hey Notes, record") |
| **Action Button (iOS)** | Map to iPhone 15+ Action Button |
| **Quick Settings Tile (Android)** | Toggle recording from notification shade |
| **Floating Bubble (Android)** | Persistent overlay button accessible in any app |

### 2.2 Recording Types

- **Ambient / Meeting recording** — captures all room audio via microphone
- **Phone call recording** — records incoming and outgoing calls (see platform notes)
- **In-app recording** — manual start/stop within the app
- **Scheduled recording** — set future recording sessions

### 2.3 AI Note Generation

- **Transcription** — full verbatim text of audio
- **Summary** — concise paragraph overview
- **Action Items** — extracted tasks with optional assignees
- **Key Topics / Tags** — auto-categorisation
- **Speaker Diarisation** — identifies and labels multiple speakers
- **Sentiment Analysis** — optional tone/mood insights
- **Custom Templates** — meeting notes, interviews, lectures, calls

### 2.4 Dashboard

- Browse, search, and filter all recordings and notes
- Inline audio player with transcript sync (word-level highlighting)
- Edit and annotate AI-generated notes
- Bulk actions (delete, export, upload)
- Storage usage overview
- Cloud sync status per recording

### 2.5 Cloud Storage Sync

- Google Drive
- iCloud Drive
- Dropbox
- Manual export (share sheet) as `.txt`, `.pdf`, `.docx`, `.mp3`/`.m4a`

---

## 3. Technical Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Mobile App (iOS / Android)         │
│                                                     │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │ Triggers │  │ Widget / │  │  Lock Screen /    │  │
│  │ Gestures │  │  Bubble  │  │  Action Button    │  │
│  └────┬─────┘  └────┬─────┘  └────────┬──────────┘  │
│       └─────────────┴─────────────────┘             │
│                      │                              │
│              ┌───────▼────────┐                     │
│              │ Recording      │                     │
│              │ Engine Service │ ◄── Background      │
│              │ (Foreground    │     Audio Session   │
│              │  Service /     │                     │
│              │  AVAudioSession│                     │
│              └───────┬────────┘                     │
│                      │                              │
│              ┌───────▼────────┐                     │
│              │ Encrypted      │                     │
│              │ Local Storage  │                     │
│              │ (SQLite + FS)  │                     │
│              └───────┬────────┘                     │
│                      │                              │
│              ┌───────▼────────┐                     │
│              │ AI Processing  │                     │
│              │ Queue (async)  │                     │
│              └───────┬────────┘                     │
│                      │                              │
│       ┌──────────────┼──────────────┐               │
│       ▼              ▼              ▼               │
│  On-Device AI    Cloud AI API   Hybrid Mode         │
│  (Whisper/       (OpenAI /      (on-device first,   │
│   on-device      Anthropic /    cloud fallback)     │
│   models)        Deepgram)                          │
│                      │                              │
│              ┌───────▼────────┐                     │
│              │   Dashboard    │                     │
│              │   (Notes,      │                     │
│              │   Recordings,  │                     │
│              │   Player)      │                     │
│              └───────┬────────┘                     │
│                      │                              │
│       ┌──────────────┼──────────────┐               │
│       ▼              ▼              ▼               │
│  Google Drive    iCloud Drive    Dropbox             │
└─────────────────────────────────────────────────────┘
```

### 3.1 Core Services

- **RecordingService** — manages audio sessions, handles interruptions, background execution
- **AIProcessingQueue** — async job queue; processes recordings sequentially or in parallel
- **EncryptionService** — AES-256 encryption for all stored audio and notes
- **SyncService** — handles cloud uploads with retry logic and conflict resolution
- **GestureDetector** — listens for trigger gestures (shake, squeeze, double-tap)
- **CallInterceptor** — hooks into telephony APIs for call recording (platform-limited)

---

## 4. Platform-Specific Considerations

### 4.1 iOS

| Feature | Approach |
|---|---|
| Background recording | `AVAudioSession` with `.record` category; declare `audio` background mode in `Info.plist` |
| Widget | `WidgetKit` — deeplinks into app to start recording immediately |
| Action Button | `UIApplicationShortcutItem` / Action Button API (iPhone 15+) |
| Lock screen | Control Centre integration via `ControlCenter` extension |
| Call recording | **Not natively supported** — use VoIP integration (CallKit) or accessibility-based audio capture. Note: iOS restricts direct call audio access; inform users of limitations. |
| Gesture trigger | `CoreMotion` for shake; custom `UIGestureRecognizer` for power button patterns |
| iCloud sync | `NSUbiquitousKeyValueStore` + CloudKit / Files API |

### 4.2 Android

| Feature | Approach |
|---|---|
| Background recording | `ForegroundService` with `RECORD_AUDIO` permission and persistent notification |
| Widget | `AppWidgetProvider` with `RemoteViews` |
| Quick Settings Tile | `TileService` |
| Floating Bubble | `WindowManager` overlay (`SYSTEM_ALERT_WINDOW` permission) |
| Lock screen | `BroadcastReceiver` for power button; accessibility service for gesture |
| Call recording | `MediaRecorder` with `VOICE_CALL` audio source on supported OEMs; note Google restrictions in Android 10+ |
| Gesture trigger | `SensorManager` (accelerometer for shake), squeeze via `KeyEvent` on supported devices |
| Cloud sync | Google Drive API (`google-api-client-android`) |

> ⚠️ **Call Recording Note:** Call recording capabilities are heavily restricted on both iOS and Android. Android support varies by manufacturer and OS version. iOS does not permit direct call audio capture. The app will implement the best available method per platform and clearly communicate limitations to users in onboarding.

---

## 5. Security & Privacy

### 5.1 Data Encryption

- **At rest:** AES-256 encryption for all audio files and note data using device-backed keystore (`Android Keystore` / iOS `Secure Enclave`)
- **In transit:** TLS 1.3 for all API calls and cloud uploads
- **Keys:** Never leave the device; cloud syncs use per-file envelope encryption

### 5.2 Authentication

- Biometric lock (Face ID / Fingerprint) to access the app
- Optional PIN fallback
- App-level lock independent of device lock screen

### 5.3 Privacy Controls

- **On-device AI mode** — audio never leaves the device (premium feature)
- Clear data retention policy; user controls auto-delete schedule
- Recording indicator always visible when active (legal & UX requirement)
- Option to disable cloud AI processing entirely
- No analytics on audio content

### 5.4 Permissions Model

| Permission | Purpose | When Requested |
|---|---|---|
| Microphone | Recording audio | First recording attempt |
| Phone / Call Log | Call recording | User explicitly enables call recording |
| Notifications | Recording status, AI complete alerts | Onboarding |
| Storage / Files | Save recordings | First save |
| Accessibility Service | Gesture triggers (optional) | User opts in to gesture triggers |
| Background App Refresh | Background processing | Onboarding |

---

## 6. AI Pipeline

### 6.1 Processing Stages

```
Audio File
    │
    ▼
[1] Pre-processing
    - Noise reduction
    - Audio normalisation
    - Speaker diarisation prep
    │
    ▼
[2] Transcription
    - On-device: Whisper (small/medium model)
    - Cloud: Deepgram Nova / OpenAI Whisper API
    - Output: timestamped word-level transcript
    │
    ▼
[3] Note Generation (LLM)
    - Input: transcript + user template preference
    - Model: Claude / GPT-4 via API, or on-device small LLM
    - Output: summary, action items, topics, tags
    │
    ▼
[4] Post-processing
    - Format into structured note (Markdown)
    - Index for search
    - Store encrypted
    │
    ▼
[5] Notify User
    - Push notification: "Your notes are ready"
    - Badge on dashboard
```

### 6.2 On-Device vs Cloud AI

| Mode | Transcription | Note Generation | Privacy | Speed | Cost |
|---|---|---|---|---|---|
| **On-Device** | Whisper small/medium | Phi-3 / Gemma 2B | Maximum | Moderate | Free |
| **Cloud** | Deepgram / Whisper API | Claude / GPT-4 | Standard | Fast | API costs |
| **Hybrid** (default) | On-device | Cloud LLM | Balanced | Fast | Low |

### 6.3 Note Templates

- General Meeting
- Phone / Video Call
- Lecture / Presentation
- Interview
- Personal Journal / Voice Memo
- Custom (user-defined prompt)

---

## 7. Cloud Storage Integration

### 7.1 Supported Providers

| Provider | Auth Method | File Format | Notes |
|---|---|---|---|
| Google Drive | OAuth 2.0 | Audio + `.md`/`.pdf` notes | Folder structure mirrored from app |
| iCloud Drive | Native Apple API | Audio + `.md`/`.pdf` notes | iOS only; automatic if enabled |
| Dropbox | OAuth 2.0 | Audio + `.md`/`.pdf` notes | Cross-platform |

### 7.2 Sync Behaviour

- **Auto-sync** toggle per provider
- Sync triggered on: recording complete, AI notes ready, Wi-Fi available
- **Conflict resolution:** app version wins by default; user prompt on conflict
- **Selective sync:** choose which recordings/folders to sync
- **Offline queue:** uploads retry automatically when connectivity restored

### 7.3 Export Formats

- Audio: `.m4a`, `.mp3`
- Notes: `.md`, `.pdf`, `.docx`, `.txt`
- Combined: `.zip` archive per recording

---

## 8. Dashboard & UI

### 8.1 Key Screens

| Screen | Description |
|---|---|
| **Home / Dashboard** | Recent recordings, quick-record button, AI processing status |
| **Recording Detail** | Audio player, synced transcript, AI notes, edit tools |
| **Library** | Searchable, filterable list of all recordings with tags |
| **Folders** | Organise recordings into custom folders/projects |
| **Settings** | AI mode, cloud accounts, security, triggers, templates |
| **Storage Overview** | Local vs cloud usage, sync status |

### 8.2 UX Principles

- Recording starts in **≤ 1 second** from any trigger
- Status always visible (animated indicator + duration counter)
- Transcript and notes load progressively as AI processes
- Offline-first — full functionality without internet (on-device AI mode)
- Dark mode support

---

## 9. Development Phases & Milestones

### Phase 1 — Foundation (Weeks 1–6)

- [ ] Project setup: React Native (or Flutter) monorepo
- [ ] Core recording engine (foreground service, AVAudioSession)
- [ ] Local encrypted storage (SQLite + file system)
- [ ] Basic home screen widget (iOS & Android)
- [ ] Minimal dashboard: list recordings, play audio
- [ ] Biometric app lock

**Milestone:** Record, store, and play back audio securely on both platforms.

### Phase 2 — AI Integration (Weeks 7–12)

- [ ] On-device transcription (Whisper small model)
- [ ] Cloud transcription fallback (Deepgram API)
- [ ] LLM note generation (Claude API)
- [ ] AI processing queue with background execution
- [ ] Push notifications on note completion
- [ ] Note viewer with transcript sync

**Milestone:** End-to-end: record → transcribe → generate notes → display.

### Phase 3 — Triggers & Gestures (Weeks 13–16)

- [ ] Shake-to-record gesture
- [ ] Lock screen shortcut (both platforms)
- [ ] Android Quick Settings tile & floating bubble
- [ ] iOS Action Button support
- [ ] Voice activation (wake word)
- [ ] Call recording integration (platform-best-effort)

**Milestone:** Users can trigger recording without opening the app.

### Phase 4 — Cloud Sync & Dashboard (Weeks 17–22)

- [ ] Google Drive OAuth + upload
- [ ] iCloud Drive integration
- [ ] Dropbox OAuth + upload
- [ ] Auto-sync engine with offline queue
- [ ] Folder management and selective sync
- [ ] Export formats (PDF, DOCX, MD)
- [ ] Full dashboard: search, filter, bulk actions, storage overview

**Milestone:** Full cloud sync working across all three providers.

### Phase 5 — Polish & Beta (Weeks 23–26)

- [ ] Speaker diarisation (multi-speaker labelling)
- [ ] Custom note templates
- [ ] On-device LLM option (Phi-3 / Gemma)
- [ ] Performance optimisation and battery impact testing
- [ ] Accessibility audit
- [ ] Beta testing (TestFlight / Play Internal Track)
- [ ] Legal review (call recording disclosures, privacy policy)

**Milestone:** Public beta ready.

### Phase 6 — Launch (Weeks 27–30)

- [ ] App Store submission
- [ ] Google Play submission
- [ ] Onboarding flow and tutorial
- [ ] Analytics (non-audio, privacy-safe usage metrics)
- [ ] Crash reporting (Sentry)
- [ ] v1.0 launch

---

## 10. Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | React Native (Expo bare workflow) or Flutter |
| **Language** | TypeScript (RN) / Dart (Flutter) |
| **Local DB** | SQLite via Drizzle ORM or Drift |
| **Encryption** | AES-256 via `react-native-keychain` / `flutter_secure_storage` |
| **Audio** | `react-native-audio-recorder-player` / Flutter `record` package |
| **Background tasks** | `react-native-background-actions` / Android WorkManager |
| **On-device AI** | ONNX Runtime Mobile, Whisper.cpp (via native module) |
| **Cloud AI** | Anthropic Claude API, Deepgram API |
| **Cloud Storage** | Google Drive REST API, Dropbox SDK, CloudKit (iOS) |
| **State management** | Zustand or Redux Toolkit |
| **Navigation** | React Navigation v7 / Go Router |
| **UI components** | NativeWind (Tailwind for RN) / Material 3 |
| **Testing** | Jest, Detox (E2E) |
| **CI/CD** | GitHub Actions + Fastlane |
| **Monitoring** | Sentry, Firebase Crashlytics |

---

## 11. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| iOS background recording killed by OS | High | High | Use `AVAudioSession` category correctly; foreground service notification |
| Call recording blocked by OS update | High | Medium | Abstract call recording layer; communicate limitations upfront |
| On-device AI too slow on older devices | Medium | Medium | Cloud fallback; show processing progress; allow overnight batch processing |
| Cloud API costs exceed projections | Medium | High | Implement usage caps; offer on-device-only tier |
| App Store rejection (call recording) | Medium | High | Full legal disclosure in app; comply with all regional laws; clear consent flow |
| User data breach | Low | Critical | Zero-knowledge local encryption; pen test before launch |
| Battery drain from background services | Medium | Medium | Aggressive power management; defer AI processing to charging |

---

## 12. Legal & Compliance

### 12.1 Call Recording Laws

Call recording legality varies significantly by jurisdiction. The app must:

- Display a **mandatory consent notice** before enabling call recording
- Support **two-party / all-party consent** beep/announcement options
- Allow users to configure their jurisdiction's requirements
- Clearly state in onboarding that **the user is responsible** for complying with local laws
- Consult legal counsel before enabling call recording in markets with strict laws (e.g., many US states, Germany, Australia)

### 12.2 Privacy & Data

- **GDPR** (EU): Data processing consent, right to erasure, data portability
- **CCPA** (California): Opt-out of data sale (N/A for on-device, but required disclosure)
- **POPIA** (South Africa): Explicit consent for personal information processing
- **Privacy Policy** must cover: what is recorded, where it is stored, how AI processes it, third-party services used

### 12.3 App Store Policies

- Apple: `NSMicrophoneUsageDescription` required; background audio entitlement requires valid use case
- Google Play: Prominent disclosure for `RECORD_AUDIO`; call recording apps may face additional review

---

## Appendix: Open Questions

- [ ] Monetisation model: freemium (limited AI notes/month) vs subscription vs one-time purchase?
- [ ] Should on-device AI be the free tier and cloud AI be premium?
- [ ] Target markets for call recording feature — some regions may require it to be disabled by default
- [ ] Support for wearables (Apple Watch, WearOS) as a recording trigger?
- [ ] Integration with calendar apps to auto-name recordings by meeting title?
- [ ] Collaboration features (shared notes) in v2?
