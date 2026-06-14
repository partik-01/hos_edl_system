Here is a clean, professional `README.md` template tailored for your GitHub repository.

---

# HOS ELD Trip Planner

A full-stack web application designed to help commercial truck drivers plan trips while ensuring compliance with FMCSA Hours of Service (HOS) regulations.

## 🚀 Overview

This project provides a comprehensive trip-planning solution. Users input their current location, pickup/dropoff points, and current 70-hour cycle usage to receive a truck-compliant route, HOS-compliant schedule, and generated ELD log sheets.

## 🛠 Tech Stack

* **Frontend:** React, TypeScript, Vite, Tailwind CSS, Leaflet.
* **Backend:** Django, Django REST Framework.
* **Routing & Geocoding:** OpenRouteService (`driving-hgv` profile).
* **Deployment:** Vercel (Static frontend + Serverless Python backend).

## ⚙️ Key Features

* **Truck Routing:** Utilizes HGV-specific routing to avoid restricted roads.
* **HOS Engine:** Simulates 11-hour driving, 14-hour duty, 30-minute break, and 10-hour reset rules.
* **Visual Logs:** Renders interactive maps with stop markers and generates 24-hour ELD log grids.
* **Compliance Report:** Automatically validates the generated schedule against core FMCSA constraints.

## 🚀 Deployment Architecture

* **Frontend:** Served as a static build via Vercel.
* **Backend:** Django runs as a Vercel serverless function, with routing handled by `vercel.json` to map `/api` requests to the Django application.

## 📦 Setup & Development

### Local Requirements

* Python 3.x
* Node.js & npm

### Running Locally

**1. Frontend:**

```bash
cd frontend
npm install
npm run dev

```

**2. Backend:**

```bash
# Assuming you are in the project root
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver

```

### Deployment

This project is configured for one-click deployment via [Vercel](https://vercel.com). Ensure you have your `ORS_API_KEY` set in your Vercel Environment Variables.

## 📝 Compliance Assumptions

* **Driver Status:** Property-carrying driver under 70-hour/8-day rule.
* **Operational:** 1 hour allotted for both pickup and dropoff; fuel stops inserted every 1,000 miles.
* **Conditions:** No adverse driving conditions or sleeper berth split-rule modeling applied.

---

*Built as a professional project for fleet compliance and dispatch optimization.*
