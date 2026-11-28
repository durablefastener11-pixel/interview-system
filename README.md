# Interview Portal (Vercel + Google Sheets)

Position-wise interview portal. Google Form responses are the candidates, each position has its own question tab, and finished interviews are saved back to the same Google Sheet.

## Portal pages
- **Overview:** totals, pending, average score, and a per-position table.
- **Pending:** candidates from the form who have no saved interview, grouped by application date. Filter by position, date range and name. "Start interview" opens the interview screen for that candidate.
- **Completed:** every saved interview with filters (position, decision, date range, name) and sorting. Click a row for the full question-wise marks, section totals, notes and form details. Print / Save as PDF and CSV download are included.
- **Interview:** pick a position and candidate, score the questions, save.

## Admin panel (Admin tab)
Opens with the admin password (`ADMIN_PASSWORD`; if it is not set, `APP_PASSWORD` is used; if neither is set the panel is open to everyone).
- **Candidates:** add, edit and delete form data (edits write only the cells you changed, so formulas are never overwritten).
- **Interviews:** edit the interviewer, decision, notes and every question mark (totals and percentages are recalculated), or delete an interview with its question rows.
- **Questions:** per position, add / edit / delete / reorder questions, choose Common or Position group, set the maximum, switch a question on or off, load the current sheet tab as a starting point, or copy another position's list. Saved lists live in the `Question Bank` tab; a position with no saved list keeps reading its sheet tab.
- **Dropdown lists & scoring:** decisions (name, colour, order), interviewer names, highest mark, the Selected / Hold percentages, mark labels.
- **Design & fields:** title, subtitle, accent colour, light/dark, corner roundness, text size, which form column is the name / position / date / phone, and which candidate fields are shown, renamed and ordered. Saved in the `Portal Settings` tab.
Every edit or delete re-checks that the row still holds the same record, so a stale screen can never change the wrong row.

## Google Sheet layout
| Tab | Purpose |
|---|---|
| Form data tab (`form details` or `Form Responses 1`) | Google Form answers. Needs a name column and a position column (found automatically from the headers). |
| One tab **named exactly like each position** (`Accountant`, `HR Manager`, `Tele-Sales Executive`, ...) | The questions for that position, in your interview-sheet layout. |
| `Interviews` | Results. Created automatically on the first save. |

**Candidates.** Read straight from the form data tab, so the TRANSPOSE/FILTER formulas in position tabs are optional. A form answer with several positions ("Data Research Assistant, Graphics Designer") makes the candidate appear under each one, and each is interviewed separately.

**Questions.** In the position tab the portal finds the first row with `QID` in one of the first 3 columns and reads downward:
- a `QID` row = section header (title is the `Question - (A) ...` cell on that row)
- a row with a QID like `A-1` / `Q05` / `12` and question text to its right = question (score cells and other numbers are ignored)
- a `▶ STAGE ...` row, a `B. SECTION NAME` row or a 🧪 row = section header
- `Total Dimension Score`, `Score %`, `Actually ASK Question Result` rows are ignored
Everything above the first `QID` row (candidate form data) is ignored.

Optional Vercel variables: `CANDIDATES_TAB` (form tab name), `POSITION_TABS` (comma list of position tab names), `EXCLUDE_TABS` (helper tabs to hide), `NAME_COLUMN` / `POSITION_COLUMN` (exact header text).

## Scoring and results (same as your sheet)
Every question uses the same options: **1 to 5** = rating, **0** = asked but not answered (counts as asked), **Not asked** = skipped (the "-" in your sheet, never counted anywhere).

Results are shown in three rows, each with the same three numbers as your sheet:
| Row | Questions included |
|---|---|
| **Common sections (A-D)** | Sections titled `(A)` to `(D)`, identical in every position tab |
| **Position-wise** | Everything after them in that position's tab (the `Question (FIELD SALES)` block, `▶` stages, numbered questions) |
| **Overall** | Both together |

- **Total score** = sum of marks (`=SUM(...)`)
- **Score % (all questions)** = total / (number of questions x 5), e.g. 31 / 225
- **Actually asked result** = total / (number of asked questions x 5)

The decision is suggested from the overall actually asked result (70% or more selected, 50 to 69% hold/trial, below 50% rejected) and can be changed before saving.

**Where results are stored in Google Sheets**
- `Interviews`: one row per interview, with overall, common and position-wise totals and percentages.
- `Interview Details`: one row per question (group, section, QID, question, score, max), created automatically. `-` means not asked.

## Recommended Vercel variable
Your workbook has many helper tabs, so list the real position tabs explicitly:
`POSITION_TABS` = `Business Development Executive - Field,Q_Accountant,Business Development Executive - Inhouse,HR Executive Assistant,Business Development Executive - OEM,Data Research,Dispatch Executive,Machine Operator,Business Development Executive - Export,Social Media Manager,Graphics Designer`

## 1. Google Cloud (service account)
1. Go to console.cloud.google.com and create a project.
2. APIs & Services > Library > enable **Google Sheets API**.
3. IAM & Admin > Service Accounts > Create. Open it > Keys > Add key > JSON. A file downloads.
4. Open your Google Sheet > Share > paste the service account email (`client_email` in the JSON) > **Editor**.

## 2. Push to GitHub
Upload this folder to a new GitHub repository.

## 3. Deploy on Vercel
1. vercel.com > Add New > Project > import the repository. No framework or build settings are needed.
2. Settings > Environment Variables, add:
   - `SHEET_ID` = id from the sheet URL
   - `GOOGLE_CLIENT_EMAIL` = `client_email` from the JSON
   - `GOOGLE_PRIVATE_KEY` = `private_key` from the JSON (paste the whole value including the `\n` characters)
   - `CANDIDATES_TAB` = `Form Responses 1` (your form tab name)
   - `APP_PASSWORD` = password for interviewers
3. Deploy (or Redeploy after adding variables).

## 4. First use
Open the site, enter the password, click **Set up sheet** once. It creates the `Interviews` tab (this also happens automatically on the first save).

Run locally: `npm i -g vercel`, copy `.env.example` to `.env.local`, then `npm install && vercel dev`.
