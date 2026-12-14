# Presentation-Only Azure Deployment Guide (Azure for Students \$100 Credit)

This guide deploys **SleepSense** to **Azure Container Apps (Consumption Plan)** strictly for your presentation (or quick testing), keeping your cost at **~\$0.00–\$0.17/day** with zero ongoing charges afterward.

---

## Architecture & Why It Preserves Your \$100 Credit

- **Single Unified Container (`Dockerfile.azure`):** Bundles the compiled React + Vite frontend (`/app/static`) and the FastAPI + `scikit-learn` Random Forest backend into **one container** on port `8000`. One HTTPS URL serves the UI, `/api/*`, and Swagger `/docs` with zero CORS issues.
- **Consumption Plan Free Grant:** Azure Container Apps gives every subscription **180,000 vCPU-seconds**, **360,000 GiB-seconds**, and **2,000,000 HTTP requests** free every month. Running SleepSense at `0.5 vCPU / 1.0 GiB RAM` for a 3-hour demo uses ~3% of that free grant (**\$0.00**).
- **Zero Log Analytics Charges:** The deployment script creates the environment with `--logs-destination none`, avoiding any Log Analytics workspace costs (**\$0.00**).
- **Single Resource Group (`rg-sleepsense-demo`):** Every resource (Container App, Container Apps Environment, and temporary ACR) lives inside one Resource Group so one command deletes 100% of resources cleanly.
- **Registry Cost Comparison:**
  - **Default (`-RegistryMode acr`):** Uses a temporary Basic Azure Container Registry (**~\$0.17/day**), built locally with Docker Desktop and deleted immediately after your demo.
  - **Zero-Cost (`-RegistryMode ghcr`):** Pulls a public image from GitHub Container Registry (**\$0.00/day**).

> **Important Note About SQLite Data:**  
> During your presentation, `scripts/azure-up.ps1` sets `minReplicas = 1` so there is zero cold start and your SQLite database (`sleepsense.db`) persists for the entire demo (live registration, login, predictions, and **My History**). When scaled to zero or deleted, SQLite resets cleanly.

---

## One-Time Setup

### 1. Set a \$5 Budget Alert (Recommended Safety Net)
1. Open [Azure Portal](https://portal.azure.com) → **Cost Management + Billing** → **Cost Management** → **Budgets**.
2. Click **+ Add**, set Amount to **`5`** (\$5 USD), and add an email alert at **50%** (\$2.50) and **100%** (\$5.00).

### 2. Install Azure CLI & Sign In
```powershell
winget install -e --id Microsoft.AzureCLI --accept-package-agreements --accept-source-agreements
az login --use-device-code
```

---

## Presentation-Day 3-Step Checklist

### Step 1 — 20 Minutes Before Presenting (Spin Up)
Make sure Docker Desktop is running, then run from the repository root:
```powershell
.\scripts\azure-up.ps1
```
*(Or using a pre-pushed GHCR image for \$0.00 registry cost:)*
```powershell
.\scripts\azure-up.ps1 -RegistryMode ghcr -Image ghcr.io/<your-github-user>/sleepsense:latest
```
The script automatically detects your Azure for Students allowed region, deploys the container, waits for `/api/health` (`model_loaded: true`), and prints your live **HTTPS URL** and **`/docs`** URL.

### Step 2 — Present Live to Your Instructor
1. Open the printed `https://...azurecontainerapps.io` URL.
2. Register a fresh user (or test guest prediction) and run the 3-step predictor wizard.
3. Show the gauge, dataset benchmark, impact drivers, **How to Reach 90%+** recommendations, and **My History**.
4. Show `/docs` for the live FastAPI Swagger documentation.

### Step 3 — Right After Class (Guarantee \$0.00 Ongoing Cost)
**Recommended (delete everything immediately):**
```powershell
.\scripts\azure-down.ps1
```
This deletes `rg-sleepsense-demo` and verifies no leftover resource groups remain.

**Optional (if your instructor asks to test the link for a few days):**
```powershell
.\scripts\azure-scale-zero.ps1
```
This scales the Container App to `minReplicas = 0` (**\$0.00** idle compute; wakes in ~3–5 seconds when opened). Remember to run `.\scripts\azure-down.ps1` once grading is finished (especially if using ACR, which charges ~\$0.17/day while present).

---

## Troubleshooting

- **`TasksOperationsNotAllowed`:** Expected if you ever run `az acr build` on Azure for Students. Our `azure-up.ps1` script never uses `az acr build`—it builds locally with `docker build --platform linux/amd64` and pushes with `docker push`.
- **`RequestDisallowedByPolicy` (Region Error):** Azure for Students restricts deployments to ~5 regions per subscription. List your allowed regions with:
  ```powershell
  az policy assignment list --query "[].parameters.listOfAllowedLocations.value[]" -o tsv
  ```
  Then pass `-Location <allowed-region>` to `.\scripts\azure-up.ps1`.
- **View Live Container Logs:**
  ```powershell
  az containerapp logs show --name sleepsense-demo --resource-group rg-sleepsense-demo --follow
  ```
