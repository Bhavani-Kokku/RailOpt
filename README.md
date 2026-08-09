# 🚆 RailOpt — Smart Railway Platform Allocation System

RailOpt is a smart railway platform allocation system designed to help railway station administrators manage train platforms efficiently.

The system allows administrators to monitor trains, update their current status, automatically allocate platforms, identify platform conflicts, and manage trains waiting for an available platform.

---

## 🎯 Project Objective

The main objective of RailOpt is to simplify railway platform management by providing an automated platform allocation system.

Instead of manually deciding which platform should be assigned to each arriving train, RailOpt analyzes the available platforms and train schedules and assigns suitable platforms automatically.

---

## ✨ Features

### 🚆 Train Management

- View today's scheduled trains
- Add new trains
- View train number and train name
- View arrival and departure times
- Set train priority
- Update train status

### 🚦 Train Status

Administrators can update trains as:

- Upcoming
- Arrived
- Delayed
- Departed

Only trains marked as **Arrived** are considered for platform allocation.

When a delayed or upcoming train arrives, the administrator can update its status to **Arrived** and run the allocation process again.

---

### 🚉 Automatic Platform Allocation

RailOpt automatically assigns available platforms to arrived trains.

The allocation system considers:

- Train arrival time
- Train departure time
- Platform availability
- Existing train allocations
- Train priority

---

### ⚠️ Conflict Detection

The system detects situations where multiple trains require the same platform during overlapping time periods.

When no suitable platform is available, the train is placed in:

**Waiting for Platform**

Once a platform becomes available, the administrator can run automatic allocation again.

---

### 🟢 Platform Status

The dashboard provides a live view of platform availability.

Each platform displays:

- Platform number
- Available / Occupied status
- Currently allocated train
- Train arrival and departure information

---

### 📋 Allocation Management

The allocation section separates active allocation information from waiting trains.

#### Currently Allocated

Shows trains that have successfully received a platform.

#### Waiting for Platform

Shows arrived trains that are currently waiting because no suitable platform is available.

---

### ⏱️ Live Current Time

The dashboard displays the current local time and updates continuously.

---

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript
- Firebase
- Firebase Firestore

---

## 🏗️ System Workflow

```text
Train Schedule
      ↓
Administrator Updates Train Status
      ↓
Train Arrived?
      ↓
     YES
      ↓
Auto Allocate Platforms
      ↓
Check Platform Availability
      ↓
 ┌───────────────┐
 │               │
Available      Not Available
 │               │
 ↓               ↓
Allocate       Waiting
Platform       for Platform
 │
 ↓
Train Departs
 │
 ↓
Platform Released
 │
 ↓
Auto Allocation Again
 │
 ↓
Waiting Train Allocated