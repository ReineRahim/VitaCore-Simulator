# VitaCore Unity Simulation

## Overview

This README documents the **Unity part** of VitaCore.

The Unity project contains the interactive EMS simulation where the learner performs:

- General impression
- AVPU assessment
- ABCDE primary assessment
- Airway management
- Breathing assessment
- Circulation assessment
- Disability assessment
- Exposure assessment
- Cardiac arrest management
- CPR and AED workflow
- Final feedback generation
- Attempt and performance saving through API requests

The Unity simulation is built using **C# scripts**, **3D patient interaction**, **UI panels**, **audio**, **animations**, and **UnityWebRequest** for backend communication.

---

## Unity Version

Recommended Unity version:

```text
Unity 2022.x
```

---

## Main Unity Scenes

### Dispatch / Login Scene

This scene is used at the beginning of the app.

It may contain:

- Login UI
- Continue button
- Scene loader
- Dispatch/start screen

Main scripts used:

- `LogInManager.cs`
- `SceneLoader.cs`
- `UserSession.cs`

---

### Scenario Scene

This is the main simulation scene.

It contains:

- Patient model
- EMS interaction objects
- ABCDE UI panels
- Inventory
- Patient monitor
- Camera targets
- CPR/AED objects
- Audio sources
- Final feedback popup

Main scripts used:

- `UIManager.cs`
- `BreathingManager.cs`
- `CirculationManager.cs`
- `DisabilityManager.cs`
- `CardiacArrestManager.cs`
- `PatientState.cs`

---

## Core Scripts

### UIManager.cs

`UIManager` is the main controller for the simulation.

It manages:

- Popup messages
- Hint system
- Scenario timer
- AVPU assessment
- ABCDE assessment order
- Airway logic
- Choking event
- Exposure/final decision
- Score and mistakes
- Strengths and improvements
- Final feedback
- Saving attempt data
- Saving performance data
- Showing the close simulation button

This script connects many other systems together.

---

### PatientState.cs

`PatientState` stores the patient's clinical data.

It includes:

- Respiratory rate
- Heart rate
- SpO2
- Chest rise finding
- Breath sounds
- Skin condition
- Pulse finding
- Capillary refill finding
- Abdomen findings
- GCS findings
- Correct GCS scores
- Blood glucose
- Pupil finding

Other scripts read from this class to display realistic patient findings.

---

### BreathingManager.cs

`BreathingManager` controls the Breathing phase of ABCDE.

It manages:

- Chest rise assessment
- Respiratory rate
- Breath sounds
- Pulse oximeter selection
- Oximeter placement
- SpO2 monitor display
- Oxygen mask selection
- Oxygen bottle selection
- Oxygen mask placement
- Oxygen flow selection
- Completion validation

The learner cannot finish Breathing until all required steps are complete.

---

### CirculationManager.cs

`CirculationManager` controls the Circulation phase.

It manages:

- Pulse check
- Pulse monitor text
- Capillary refill
- Skin check
- Abdomen panel
- Right Upper Quadrant check
- Left Upper Quadrant check
- Right Lower Quadrant check
- Left Lower Quadrant check
- Completion validation

The learner must complete all circulation checks before continuing.

---

### DisabilityManager.cs

`DisabilityManager` controls the Disability phase.

It manages:

- Eye response
- Verbal response
- Motor response
- GCS dropdown scoring
- Pupil check
- Flashlight selection
- Glucometer selection
- Blood glucose check
- Patient hand animation
- Patient eye visuals
- Completion validation

The learner must correctly calculate GCS and check pupils and glucose.

---

### CardiacArrestManager.cs

`CardiacArrestManager` controls the cardiac arrest extension of the scenario.

It manages:

- Transport phase
- Patient deterioration
- Responsiveness reassessment
- Pulse and breathing check
- Cardiac arrest confirmation
- CPR decision
- Moving patient to floor
- Removing clothes
- AED placement
- AED pad placement
- Ambu bag placement
- CPR ratio question
- Chest compressions
- Rescue breaths
- AED rhythm analysis
- Shock/no shock workflow
- ROSC
- AED removal
- Final transport
- Scenario completion

---

### CameraController.cs

`CameraController` moves the camera smoothly to specific target views.

Used for:

- Above patient view
- Airway view
- Breathing view
- Stretcher view
- Floor CPR view

It disables `FollowPlayer` when moving to fixed clinical assessment views.

---

### FollowPlayer.cs

`FollowPlayer` keeps the camera positioned relative to the player during movement.

It uses a fixed offset from the player object.

---

### PlayerController.cs

`PlayerController` handles basic movement using Unity input axes:

- Horizontal input
- Vertical input

This allows simple player navigation in the scene.

---

### PatientVoice.cs

`PatientVoice` controls:

- Patient voice audio
- Jaw movement while speaking
- Opening mouth for inspection
- Closing mouth after inspection

This is used mainly during AVPU and Airway assessment.

---

### LogInManager.cs

`LogInManager` handles login from Unity.

It:

1. Reads email and password input fields.
2. Sends login data to the backend API.
3. Receives JWT token and user data.
4. Saves token in `UserSession`.
5. Loads the game scene after successful login.

---

### UserSession.cs

`UserSession` stores login session data globally.

It stores:

- `AuthToken`
- `UserId`
- `Email`

Other scripts use this token to send authenticated API requests.

---

### SceneLoader.cs

`SceneLoader` loads another Unity scene by name.

Used by buttons such as:

- Continue
- Start Simulation
- Next Scene

The target scene must be added to Unity Build Settings.

---

### SimulationCloseButton.cs

`SimulationCloseButton` closes the simulation.

In a built app:

```csharp
Application.Quit();
```

In Unity Editor, it stops Play Mode.

---

## Interaction Scripts

These scripts are usually attached to clickable objects with colliders.

### MouthClick.cs

Used during Airway assessment.

It:

- Shows "Open / Close Mouth" hint on hover
- Calls `ToggleMouthAssessment()` when clicked

---

### SolidObjectClick.cs

Used when a visible airway obstruction is clicked.

It calls:

```csharp
uiManager.OnSolidObjectClicked();
```

---

### ChestHoverButton.cs

Used during Breathing assessment.

It:

- Shows chest arrow on hover
- Hides chest arrow on exit
- Calls chest rise assessment on click

---

### FingerClick.cs

Used during Breathing assessment.

It lets the learner place the oximeter on the patient's finger.

---

### FaceClick.cs

Used during Breathing assessment.

It lets the learner place the oxygen mask on the patient's face.

---

### OximeterPulseClick.cs

Used during Circulation assessment.

It triggers pulse checking.

---

### FingerCapRefillClick.cs

Used during Circulation assessment.

It triggers capillary refill checking.

---

### SkinClick.cs

Used during Circulation assessment.

It triggers skin assessment.

---

### AbdomenClick.cs

Used during Circulation assessment.

It opens the abdomen assessment panel.

---

### CirculationHoverText.cs

Shows hover hints only during the Circulation phase.

Used for objects such as:

- Pulse area
- Skin area
- Capillary refill area

---

### DisabilityFingerClick.cs

Used during Disability assessment.

It lets the learner use the glucometer on the patient's finger.

---

### EyeClick.cs

Used during Disability assessment.

It lets the learner use the flashlight on the patient's eyes.

---

### DisabilityHoverText.cs

Shows hover hints only during the Disability phase.

---

### FloorClick.cs

Used during Cardiac Arrest.

It moves the patient to the floor for CPR.

---

### RemoveClothesClick.cs

Used during Cardiac Arrest.

It removes clothing to expose the chest before CPR and AED use.

---

### AEDInventoryClick.cs

Used to place the AED machine beside the patient.

---

### AEDPadTargetClick.cs

Used to place AED pads.

It supports:

- Upper right pad
- Lower left pad

---

### AmbuClick.cs

Used during CPR.

It gives rescue breaths using the Ambu bag.

---

## Data Classes

### AttemptData.cs

Stores attempt data sent to the backend.

Fields include:

- `scenario_id`
- `score`
- `passed`
- `time_seconds`
- `details_json`

---

### AttemptDetails.cs

Stores detailed feedback inside attempt data.

Fields include:

- `mistakes`
- `strengths`
- `improvements`
- `completion_time`

---

### PerformanceData.cs

Stores detailed performance metrics.

Fields include:

- `scenarioId`
- `completionTimeSeconds`
- `totalActions`
- `wrongActions`
- `criticalMistakes`
- `finalScore`
- `passed`
- `strengthsText`
- `weaknessesText`
- `summaryText`

---

## Unity Setup Requirements

### 1. Add Scenes to Build Settings

Go to:

```text
File > Build Settings
```

Add:

- Dispatch/Login scene
- Main scenario scene

The scene names must match the names used in scripts.

Example:

```csharp
public string gameSceneName = "Scenario1";
```

---

### 2. Assign Script References in Inspector

Many scripts require references to be dragged manually in the Unity Inspector.

Examples:

- `UIManager` reference
- `BreathingManager` reference
- `CirculationManager` reference
- `DisabilityManager` reference
- `CardiacArrestManager` reference
- UI panels
- TMP text objects
- buttons
- audio sources
- camera targets
- patient objects

---

### 3. Add Colliders to Clickable Objects

Scripts using `OnMouseDown`, `OnMouseEnter`, and `OnMouseExit` require colliders.

Examples:

- Patient mouth
- Chest
- Finger
- Face
- Skin
- Abdomen
- Eyes
- Floor
- AED pad targets
- Clothing object

Without colliders, mouse interaction will not work.

---

### 4. Configure Button OnClick Events

For UI buttons, connect the correct method in the Inspector.

Examples:

- General Impression button -> `UIManager.ShowGeneralImpression()`
- Begin Assessment button -> `UIManager.StartAVPU()`
- Airway button -> `UIManager.ChooseAirway()`
- Breathing Done button -> `BreathingManager.ConfirmBreathing()`
- Circulation Done button -> `CirculationManager.ConfirmCirculation()`
- Disability Done button -> `DisabilityManager.ConfirmDisability()`
- Close button -> `UIManager.CloseSimulation()` or `SimulationCloseButton.CloseSimulation()`

---

## Timer System

The timer starts when the scenario begins.

It displays time in:

```text
MM:SS
```

The timer stops when final feedback is shown.

Methods:

```csharp
StopScenarioTimer()
GetFormattedScenarioTime()
GetScenarioTimeSeconds()
```

---

## Scoring System

The simulation starts with:

```text
Score = 100
```

Each mistake removes:

```text
5 points
```

Score cannot go below 0.

Strengths and mistakes are stored in lists and used for final feedback.

---

## Final Feedback

At the end of the simulation, Unity displays:

- Scenario time
- Score
- Total mistakes
- Performance level
- Improvement notes
- Clinical reminder

The system also sends attempt and performance data to the backend.

---

## Backend API Communication

Unity sends data using:

```csharp
UnityWebRequest
```

Main URLs:

```csharp
http://127.0.0.1:5001/api/auth/login
http://127.0.0.1:5001/api/attempts
http://127.0.0.1:5001/api/performance
```

Authenticated requests use:

```text
Authorization: Bearer <token>
```

The token is stored in:

```csharp
UserSession.AuthToken
```

---

## Important Notes

### Closing the Simulation

Do not close the simulation immediately before saving finishes.

If the app closes too early, UnityWebRequest may be interrupted and data may not reach the backend.

The close button should appear only after final feedback/save logic is triggered.

---

### Localhost Backend

During development, Unity communicates with:

```text
127.0.0.1:5001
```

Make sure the backend server is running before testing login or saving.

---

### Unity Editor Testing

When testing in Unity Editor:

- `Application.Quit()` will not close the editor
- Editor-specific code stops Play Mode instead

---

## Common Issues

### Login Failed: Cannot Connect to Destination Host

Possible causes:

- Backend is not running
- Wrong port
- Wrong login URL
- Electron/backend not started
- Firewall/network issue

Check that backend shows:

```text
Server running on http://127.0.0.1:5001
```

---

### Clicks Not Working

Possible causes:

- Object has no collider
- Script reference missing
- Assessment phase is not active
- Camera is not detecting the object
- Object is inactive

---

### Data Not Saving

Possible causes:

- No auth token
- Backend not running
- Wrong endpoint URL
- App closed before request completed
- Scenario ID does not exist in database
- Backend route requires authentication

---

## Recommended Folder Structure

```text
Assets/
├── Scripts/
│   ├── Managers/
│   │   ├── UIManager.cs
│   │   ├── BreathingManager.cs
│   │   ├── CirculationManager.cs
│   │   ├── DisabilityManager.cs
│   │   └── CardiacArrestManager.cs
│   ├── Interaction/
│   │   ├── MouthClick.cs
│   │   ├── FingerClick.cs
│   │   ├── FaceClick.cs
│   │   ├── SkinClick.cs
│   │   ├── AbdomenClick.cs
│   │   └── EyeClick.cs
│   ├── Data/
│   │   ├── PatientState.cs
│   │   ├── AttemptData.cs
│   │   ├── PerformanceData.cs
│   │   └── UserSession.cs
│   ├── Camera/
│   │   ├── CameraController.cs
│   │   └── FollowPlayer.cs
│   └── Utility/
│       ├── SceneLoader.cs
│       └── SimulationCloseButton.cs
├── Scenes/
├── Prefabs/
├── Audio/
├── Materials/
└── UI/
```

---

## Authors

- Reine Rahim
- Mira Mheish

---

## Purpose

This Unity simulation was developed as part of the VitaCore senior project to support EMS and EMT-B training through interactive medical simulation.
