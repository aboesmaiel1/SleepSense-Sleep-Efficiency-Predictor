# SleepSense — User Guide

Welcome to **SleepSense**, your guided Sleep Efficiency Predictor. In about one minute, SleepSense evaluates your sleep schedule, sleep stages, and daily lifestyle habits to estimate your sleep efficiency and highlight the highest-leverage improvements you can make.

---

## 1. Creating an Account or Signing In

You can use SleepSense either **with a free account** (recommended to save your history and track progress) or **as a guest**.

### Sign Up (`/register`)
1. Click **Get Started** or **Create Account** in the top navigation bar.
2. Enter your **First Name**, **Last Name**, and **Email Address**.
3. Create a **Password** (minimum 8 characters) — the 4-bar strength indicator updates live as you type.
4. Confirm your password, check the Terms & Privacy agreement, and click **Create Account & Continue →**.
5. You will be signed in immediately and taken to **Step 1: Personal Profile**.

### Sign In (`/login`)
- Enter your registered email and password.
- Check **Remember me for 30 days** to stay signed in across browser restarts (unchecking keeps your session active for 24 hours).
- Alternatively, use **Continue with Google** or **Continue with Apple**, or click **Continue as guest** to run a quick prediction without saving history.

---

## 2. Completing the 3-Step Predictor Wizard

The top **Progress Stepper** (`1 Profile` → `2 Sleep` → `3 Habits`) shows your current step and lets you click back to any completed step at any time.

### Step 1 — Personal Profile
1. **Age:** Enter your age in years (`9–69`).
2. **Gender:** Select **Female** or **Male**.
3. Click **Continue to Sleep Schedule →**.
   - *Tip:* Want to test the app immediately? Click **Fill Sample Data** to populate realistic sample answers across all 3 steps.

### Step 2 — Sleep Schedule & Stages
1. **Bedtime & Wake-up Time:** Pick when you went to bed and when you woke up.
   - SleepSense automatically displays the extracted hour (`Hr 00–23`) and **auto-calculates your Sleep Duration** (even across midnight). You can still edit **Sleep Duration** manually (`5.0–10.0 hrs`).
2. **Nighttime Awakenings:** Select how many times you fully woke up during the night (`0`, `1`, `2`, `3`, or `4+`).
3. **Sleep Stage Breakdown:** Enter your **Deep Sleep %**, **REM Sleep %**, and **Light Sleep %**.
   - The three stages must add up to **`Total: 100%`** (the badge turns green when valid).
   - **Don't have a sleep tracker (Apple Watch, Fitbit, Oura, Samsung Health)?** Click **"Don't know? Use typical values"** to automatically fill dataset averages (**Deep 53%**, **REM 23%**, **Light 24%**).
4. Click **Continue to Lifestyle Habits →**.

### Step 3 — Daily Lifestyle Habits
Select your habits from the past 24 hours / week:
- **Caffeine Intake (`mg/day`):** `0`, `25`, `50`, `75`, or `100+` *(1 cup of tea ≈ 25–50 mg, 1 cup of coffee ≈ 95 mg)*.
- **Alcohol (`drinks`):** `0` to `5` standard drinks before bed.
- **Exercise (`days/wk`):** `0` to `5` days with 30+ minutes of physical activity.
- **Smoking Status:** **Non-Smoker** or **Smoker**.

Review the green summary banner confirming your completed Step 1 & Step 2 data (click **Edit previous** if you want to revise anything), then click **Predict Sleep Efficiency →**.

---

## 3. Interpreting Your Prediction Dashboard

Once submitted, SleepSense displays your **2-column Prediction Output Dashboard**:

### A. Predicted Efficiency Score & Category (Top-Right Dark Card)
Your score represents the estimated proportion of time in bed spent in effective, restorative sleep:

| Score Range | Category | What It Means |
|---|---|---|
| **85% – 100%** | **Optimal Sleep** | Highly consolidated, restorative sleep efficiency. |
| **75% – 84%** | **Good Sleep** | Solid sleep efficiency with room for minor habit tweaks. |
| **65% – 74%** | **Fair Sleep** | Noticeable fragmentation or lifestyle drag reducing efficiency. |
| **Below 65%** | **Poor Sleep** | Significant disruption from awakenings, low deep sleep, or habits. |

### B. vs. Dataset Benchmark
The horizontal scale compares your predicted score against the **370 cleaned profiles** in the dataset:
- **50% min** — Lowest efficiency in the cleaned reference dataset.
- **Avg 79%** — Vertical tick showing the dataset mean.
- **You XX%** — Highlighted dot marking your position, paired with your relative percentile (e.g., **Top 25%**).
- **±4.2% RMSE** — Typical prediction margin of the 200-tree Random Forest model.

### C. Key Impact Drivers
Shows the top 4 features that most strongly influenced your specific score, combining the model's learned feature importances with your entered values:
- **`+Strong Positive` / `+Healthy Low` / `+Supportive` (Green):** Habits or sleep stages boosting your score.
- **`Mild Drag` (Amber):** Moderate factors pulling your score slightly below its potential.
- **`Major Drag` (Coral):** High-impact disruptors (such as multiple awakenings, high alcohol, smoking, or low deep sleep).

### D. How to Reach 90%+ (Personalized Recommendations)
Actionable, priority-ranked tips generated dynamically from your specific drags (or maintenance advice if you already score 90%+).

### E. Live "What-If" Experimentation
Use the compact editable cards on the **left column** to test changes immediately — for example, lower **Awakenings** from `2` to `0` or set **Alcohol** to `0` — then click **Re-Predict Sleep Efficiency →** to see how much your forecast improves. Click **Clear & Start Over** (or **Reset** in the header) to begin a fresh assessment.

---

## 4. Tracking Progress in My History

When signed in, open **My History** from the top navigation bar (or your user profile dropdown):
- View your **Total Predictions**, **Average Efficiency**, **Best Score**, and **Recent Trend** (comparing your newest score against your earlier average).
- Click **Inspect** on any saved row to reopen its full visual breakdown in the Prediction Dashboard.
- Click the **Trash** icon to permanently delete an entry.

You can also explore **How It Works** (model architecture and trained feature importances) and **Dataset** (all 13 input features and averages) from the navigation bar at any time.

---

## 5. Common Validation Tips

- **Age out of range:** Must be a whole number between `9` and `69`.
- **Sleep Duration out of range:** Must be between `5.0` and `10.0` hours.
- **Sleep Stages do not sum to 100%:** Adjust Deep, REM, and Light so the total badge shows `Total: 100%`, or click **Use typical values**.
- **Server connection error:** Ensure the FastAPI backend is running at `http://127.0.0.1:8000` (or `http://localhost:8000` when using Docker).
