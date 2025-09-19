# Medication Reminder System

## Overview
The medication reminder system automatically sends notifications to patients when it's time to take their medications. This is implemented through a scheduled service that runs every minute to check for and process pending medication reminders.

## Components

### 1. MedicationReminderService
This service is responsible for:
- Running on a scheduled basis (every minute)
- Finding all active medication reminders that need to be processed
- Sending notifications to patients
- Marking processed reminders as inactive

### 2. Integration with NotificationService
The reminder service uses the existing NotificationService to send medication reminders to patients.

### 3. Database Tables
The system uses the following tables:
- `medication_reminders` - Stores reminder schedules
- `patient_medications` - Stores medication information
- `notifications` - Stores sent notifications

## How it Works

1. When a medication with reminders is created, entries are added to the `medication_reminders` table with `reminder_active` set to `true`.
2. The `MedicationReminderService` runs every minute and checks for active reminders scheduled for the current time window.
3. For each matching reminder, the service:
   - Sends a notification to the patient
   - Marks the reminder as inactive (`reminder_active = false`)

## Testing
For testing purposes, a special admin-only endpoint is available:
```
POST /api/medication-reminders/test/process
```
This endpoint manually triggers the reminder processing without waiting for the scheduled task.

## Troubleshooting
If reminders are not working:
1. Check that reminders are being created with `reminder_active = true`
2. Verify that the scheduled service is running (check logs for "Checking medication reminders...")
3. Check for any errors in the server logs during reminder processing
