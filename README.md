# AI-Based Medicine Reminder System — Backend

Django REST Framework API with PostgreSQL. This is a backend starter implementation for the project; AI recommendation/integration and scheduled push notifications are intentionally left for later integration.

## 1. Requirements
- Python 3.10+
- PostgreSQL 13+

## 2. Setup
```bash
python -m venv venv
# Windows: venv\\Scripts\\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
```
Copy `.env.example` to `.env`, then set your PostgreSQL database credentials. Create a database named `medicine_reminder` (or update `DB_NAME`).

## 3. Run
```bash
python manage.py makemigrations medicines reminders
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
API base URL: `http://127.0.0.1:8000/api/`

## 4. API endpoints
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/auth/register/` | Create account | No |
| POST | `/auth/login/` | Get JWT access/refresh tokens | No |
| POST | `/auth/refresh/` | Refresh access token | No |
| GET | `/auth/me/` | Current user profile | Yes |
| GET/POST | `/medicines/` | List/create medicines | Yes |
| GET/PUT/PATCH/DELETE | `/medicines/{id}/` | Manage one medicine | Yes |
| GET/POST | `/reminders/schedules/` | List/create reminder schedules | Yes |
| GET/PUT/PATCH/DELETE | `/reminders/schedules/{id}/` | Manage a schedule | Yes |
| GET/POST | `/reminders/logs/` | List/create dose logs | Yes |

For protected endpoints send: `Authorization: Bearer <access_token>`.

### Example registration JSON
```json
{"username":"sneha","email":"sneha@example.com","first_name":"Sneha","last_name":"Roy","password":"StrongPass123"}
```
### Example login JSON
```json
{"username":"sneha","password":"StrongPass123"}
```
### Example medicine JSON
```json
{"name":"Vitamin D","dosage":"1 tablet","instructions":"After breakfast","start_date":"2026-12-28","end_date":"2027-01-28","is_active":true}
```
### Example reminder JSON
```json
{"medicine":1,"scheduled_time":"09:00:00","days":["MON","TUE","WED","THU","FRI","SAT","SUN"],"is_active":true}
```
### Example dose log JSON
```json
{"reminder":1,"scheduled_for":"2026-12-28T09:00:00+06:00","status":"TAKEN","note":"Taken after breakfast"}
```

## Notes
- Each authenticated user can access only their own medicines, reminders and dose logs.
- This API stores reminder schedules; it does not yet send SMS/push notifications automatically.
- Do not commit `.env` or real credentials to GitHub.
