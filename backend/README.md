# Attendance Tracker Backend

## Setup

1. Copy `.env.example` to `.env`.
2. Set `MONGO_URI` to your MongoDB connection string.
3. Run `npm install`.
4. Run `npm run dev` for development or `npm start` for production.

## Timetable CSV

The CSV file must contain a `Day` column and one or more `Period N` columns:

```csv
Day,Period 1,Period 2,Period 3
Monday,Mathematics,Physics,Chemistry
Tuesday,English,Lab,Mathematics
```

Upload with multipart form data:

- `timetable`: the CSV file
- `months`: positive integer
- `startDate`: optional `YYYY-MM-DD`; defaults to today

## API routes

- `GET /api/v1/students/:rollNumber` - find a student
- `POST /api/v1/students` - add a student
- `POST /api/v1/timetable/:rollNumber/upload` - upload timetable
- `GET /api/v1/timetable/:rollNumber/config` - get timetable configuration
- `GET /api/v1/timetable/:rollNumber/date/:date` - get a day's timetable
- `POST /api/v1/timetable/:rollNumber/attendance` - save day or period attendance
- `GET /api/v1/timetable/:rollNumber/attendance` - get attendance records
- `GET /api/v1/timetable/:rollNumber/attendance/matrix` - get date-by-period matrix
- `GET /api/v1/timetable/:rollNumber/attendance/summary` - get subject totals
- `GET /api/v1/predict/:rollNumber/subjects` - get prediction subjects
- `POST /api/v1/predict/:rollNumber/subjects` - add a subject
- `PUT /api/v1/predict/:rollNumber/subjects/:subjectId` - update a subject
- `DELETE /api/v1/predict/:rollNumber/subjects/:subjectId` - delete a subject
- `POST /api/v1/predict/:rollNumber/simulate` - simulate skipped classes

For period attendance, send `{ "date": "YYYY-MM-DD", "periodNumber": 1, "status": "Present" }`.
For whole-day attendance, send `{ "date": "YYYY-MM-DD", "dayStatus": "Holiday" }`.
